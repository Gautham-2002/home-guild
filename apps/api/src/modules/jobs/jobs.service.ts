import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
} from "@nestjs/common";
import { InjectDataSource, InjectRepository } from "@nestjs/typeorm";
import { DataSource, Repository } from "typeorm";
import { InjectPinoLogger, PinoLogger } from "nestjs-pino";
import {
  JobStatus,
  Urgency,
  VALID_JOB_TRANSITIONS,
} from "@kaamwala/shared-types";

import { Customer } from "../customers/entities/customer.entity";
import { Category } from "../workers/entities/category.entity";
import { User } from "../auth/entities/user.entity";

import { Job } from "./entities/job.entity";
import { CreateJobDto } from "./dto/create-job.dto";
import { JobFiltersDto } from "./dto/job-filters.dto";



@Injectable()
export class JobsService {
  constructor(
    @InjectRepository(Job)
    private readonly jobRepo: Repository<Job>,
    @InjectRepository(Customer)
    private readonly customerRepo: Repository<Customer>,
    @InjectRepository(Category)
    private readonly categoryRepo: Repository<Category>,
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
    @InjectDataSource()
    private readonly db: DataSource,
    @InjectPinoLogger(JobsService.name)
    private readonly logger: PinoLogger,
  ) {}

  // ── Post a job ────────────────────────────────────────────────────────────

  async postJob(userId: string, dto: CreateJobDto): Promise<Job> {
    // Find or create customer record for this user
    let customer: Customer | null = await this.customerRepo.findOne({
      where: { user_id: userId },
    });
    if (!customer) {
      // Explicit type annotation avoids TypeORM save() overload ambiguity
      const created: Customer = this.customerRepo.create({ user_id: userId });
      customer = await this.customerRepo.save(created);
    }

    const category = await this.categoryRepo.findOne({
      where: { id: dto.category_id, is_active: true },
    });
    if (!category) {
      throw new NotFoundException(`Category ${dto.category_id} not found`);
    }

    const job = this.jobRepo.create({
      customer_id: customer.id,
      category_id: dto.category_id,
      title: dto.title ?? null,
      description: dto.description,
      photo_keys: dto.photo_keys ?? null,
      budget_min: dto.budget_min !== undefined ? String(dto.budget_min) : null,
      budget_max: dto.budget_max !== undefined ? String(dto.budget_max) : null,
      urgency: dto.urgency ?? Urgency.FLEXIBLE,
      address_text: dto.address_text,
      locality: dto.locality ?? null,
      pincode: dto.pincode ?? null,
      lat: String(dto.lat),
      lng: String(dto.lng),
      preferred_date: dto.preferred_date ?? null,
      preferred_time: dto.preferred_time ?? null,
      status: JobStatus.POSTED,
    });

    const saved = await this.jobRepo.save(job);
    this.logger.info(
      { jobId: saved.id, customerId: customer.id },
      "Job posted",
    );
    return saved;
  }

  // ── Customer: list my jobs ────────────────────────────────────────────────

  async listMyJobs(
    userId: string,
    filters: JobFiltersDto,
  ): Promise<{ jobs: Job[]; total: number }> {
    const customer = await this.customerRepo.findOne({
      where: { user_id: userId },
    });
    if (!customer) return { jobs: [], total: 0 };

    const qb = this.jobRepo
      .createQueryBuilder("j")
      .leftJoinAndSelect("j.category", "cat")
      .where("j.customer_id = :cid", { cid: customer.id })
      .andWhere("j.deleted_at IS NULL")
      .orderBy("j.created_at", "DESC")
      .take(filters.limit ?? 20)
      .skip(filters.offset ?? 0);

    if (filters.status) {
      qb.andWhere("j.status = :status", { status: filters.status });
    }

    const [jobs, total] = await qb.getManyAndCount();
    return { jobs, total };
  }

  // ── Get single job ────────────────────────────────────────────────────────

  async getJob(jobId: string, userId?: string): Promise<Job> {
    const job = await this.jobRepo.findOne({
      where: { id: jobId },
      relations: ["category", "customer"],
      withDeleted: false,
    });

    if (!job) throw new NotFoundException("Job not found");

    return job;
  }

  // ── Cancel a job (customer) ───────────────────────────────────────────────

  async cancelJob(jobId: string, userId: string): Promise<Job> {
    const customer = await this.customerRepo.findOne({
      where: { user_id: userId },
    });
    if (!customer) throw new ForbiddenException("Customer profile not found");

    const job = await this.jobRepo.findOne({ where: { id: jobId } });
    if (!job) throw new NotFoundException("Job not found");

    if (job.customer_id !== customer.id) {
      throw new ForbiddenException("You do not own this job");
    }

    return this.transitionJob(jobId, JobStatus.CANCELLED, userId);
  }

  // ── State machine ─────────────────────────────────────────────────────────

  /**
   * Transitions a job to a new status.
   * Uses a pessimistic write lock to prevent race conditions.
   * All timestamp fields (matched_at, started_at, completed_at) are set here.
   */
  async transitionJob(
    jobId: string,
    to: JobStatus,
    actorId: string,
  ): Promise<Job> {
    return this.db.transaction(async (manager) => {
      const job = await manager.findOneOrFail(Job, {
        where: { id: jobId },
        lock: { mode: "pessimistic_write" },
      });

      const allowed = VALID_JOB_TRANSITIONS[job.status];
      if (!allowed.includes(to)) {
        throw new BadRequestException(
          `Cannot transition job from '${job.status}' to '${to}'`,
        );
      }

      job.status = to;
      if (to === JobStatus.IN_PROGRESS) job.started_at = new Date();
      if (to === JobStatus.COMPLETED) job.completed_at = new Date();
      if (to === JobStatus.MATCHED) job.matched_at = new Date();

      const saved = await manager.save(job);

      this.logger.info(
        { jobId, from: job.status, to, actorId },
        "Job status transitioned",
      );

      return saved;
    });
  }

  // ── Expire jobs (called by scheduler) ────────────────────────────────────

  async expireOverdueJobs(): Promise<number> {
    const expired = await this.jobRepo
      .createQueryBuilder("j")
      .where("j.status IN (:...statuses)", {
        statuses: [JobStatus.POSTED, JobStatus.BIDDING],
      })
      .andWhere("j.expires_at < NOW()")
      .andWhere("j.deleted_at IS NULL")
      .getMany();

    for (const job of expired) {
      await this.transitionJob(job.id, JobStatus.EXPIRED, "system");
    }

    if (expired.length > 0) {
      this.logger.info({ count: expired.length }, "Expired overdue jobs");
    }

    return expired.length;
  }

  // ── Set accepted bid ─────────────────────────────────────────────────────

  async setAcceptedBid(
    jobId: string,
    bidId: string,
    workerId: string,
  ): Promise<Job> {
    return this.db.transaction(async (manager) => {
      const job = await manager.findOneOrFail(Job, {
        where: { id: jobId },
        lock: { mode: "pessimistic_write" },
      });

      if (job.status !== JobStatus.BIDDING && job.status !== JobStatus.POSTED) {
        throw new BadRequestException(
          "Job is not in a state where a bid can be accepted",
        );
      }

      job.accepted_bid_id = bidId;
      job.status = JobStatus.MATCHED;
      job.matched_at = new Date();

      return manager.save(job);
    });
  }
}
