import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  ConflictException,
  BadRequestException,
} from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { InjectPinoLogger, PinoLogger } from "nestjs-pino";
import { BidStatus, JobStatus, KycStatus } from "@kaamwala/shared-types";

import { Job } from "../jobs/entities/job.entity";
import { Worker } from "../workers/entities/worker.entity";
import { JobsService } from "../jobs/jobs.service";

import { Bid } from "./entities/bid.entity";
import { CreateBidDto } from "./dto/create-bid.dto";



@Injectable()
export class BidsService {
  constructor(
    @InjectRepository(Bid)
    private readonly bidRepo: Repository<Bid>,
    @InjectRepository(Job)
    private readonly jobRepo: Repository<Job>,
    @InjectRepository(Worker)
    private readonly workerRepo: Repository<Worker>,
    private readonly jobsService: JobsService,
    @InjectPinoLogger(BidsService.name)
    private readonly logger: PinoLogger,
  ) {}

  // ── Submit a bid ──────────────────────────────────────────────────────────

  async submitBid(userId: string, dto: CreateBidDto): Promise<Bid> {
    const worker = await this.workerRepo.findOne({
      where: { user_id: userId },
    });
    if (!worker) throw new NotFoundException("Worker profile not found");

    if (worker.kyc_status !== KycStatus.APPROVED) {
      throw new ForbiddenException(
        "KYC must be approved before you can submit bids",
      );
    }

    const job = await this.jobRepo.findOne({ where: { id: dto.job_id } });
    if (!job) throw new NotFoundException("Job not found");

    if (job.status !== JobStatus.POSTED && job.status !== JobStatus.BIDDING) {
      throw new BadRequestException("This job is no longer accepting bids");
    }

    // Prevent duplicate bids
    const existing = await this.bidRepo.findOne({
      where: { job_id: dto.job_id, worker_id: worker.id },
    });
    if (existing) {
      throw new ConflictException(
        "You have already submitted a bid for this job",
      );
    }

    const bid = await this.bidRepo.save(
      this.bidRepo.create({
        job_id: dto.job_id,
        worker_id: worker.id,
        amount: String(dto.amount),
        note: dto.note ?? null,
        eta_minutes: dto.eta_minutes ?? null,
        status: BidStatus.PENDING,
      }),
    );

    // Transition job to BIDDING on first bid
    if (job.status === JobStatus.POSTED) {
      await this.jobsService.transitionJob(job.id, JobStatus.BIDDING, userId);
    }

    this.logger.info(
      { bidId: bid.id, jobId: dto.job_id, workerId: worker.id },
      "Bid submitted",
    );

    return bid;
  }

  // ── List bids for a job ───────────────────────────────────────────────────

  async listBidsForJob(jobId: string, customerId: string): Promise<Bid[]> {
    const job = await this.jobRepo.findOne({
      where: { id: jobId },
      relations: ["customer"],
    });
    if (!job) throw new NotFoundException("Job not found");

    if (job.customer.user_id !== customerId) {
      throw new ForbiddenException("You do not own this job");
    }

    return this.bidRepo.find({
      where: { job_id: jobId },
      relations: ["worker"],
      order: { created_at: "ASC" },
    });
  }

  // ── Accept a bid ──────────────────────────────────────────────────────────

  async acceptBid(bidId: string, userId: string): Promise<Bid> {
    const bid = await this.bidRepo.findOne({
      where: { id: bidId },
      relations: ["job", "job.customer"],
    });
    if (!bid) throw new NotFoundException("Bid not found");

    if (bid.job.customer.user_id !== userId) {
      throw new ForbiddenException("You do not own the job for this bid");
    }

    if (bid.status !== BidStatus.PENDING) {
      throw new BadRequestException(
        `Bid is already ${bid.status} and cannot be accepted`,
      );
    }

    // Reject all other pending bids
    await this.bidRepo
      .createQueryBuilder()
      .update()
      .set({ status: BidStatus.REJECTED })
      .where("job_id = :jobId AND id != :bidId AND status = :status", {
        jobId: bid.job_id,
        bidId: bid.id,
        status: BidStatus.PENDING,
      })
      .execute();

    // Accept this bid and transition job to MATCHED
    bid.status = BidStatus.ACCEPTED;
    await this.bidRepo.save(bid);

    await this.jobsService.setAcceptedBid(bid.job_id, bid.id, bid.worker_id);

    this.logger.info(
      { bidId, jobId: bid.job_id, workerId: bid.worker_id },
      "Bid accepted — job matched",
    );

    return bid;
  }

  // ── Withdraw a bid (worker) ───────────────────────────────────────────────

  async withdrawBid(bidId: string, userId: string): Promise<Bid> {
    const worker = await this.workerRepo.findOne({
      where: { user_id: userId },
    });
    if (!worker) throw new NotFoundException("Worker profile not found");

    const bid = await this.bidRepo.findOne({
      where: { id: bidId, worker_id: worker.id },
    });
    if (!bid) throw new NotFoundException("Bid not found");

    if (bid.status !== BidStatus.PENDING) {
      throw new BadRequestException(
        `Cannot withdraw a bid with status '${bid.status}'`,
      );
    }

    bid.status = BidStatus.WITHDRAWN;
    return this.bidRepo.save(bid);
  }

  // ── Get my bids (worker view) ─────────────────────────────────────────────

  async listMyBids(userId: string): Promise<Bid[]> {
    const worker = await this.workerRepo.findOne({
      where: { user_id: userId },
    });
    if (!worker) throw new NotFoundException("Worker profile not found");

    return this.bidRepo.find({
      where: { worker_id: worker.id },
      relations: ["job", "job.category"],
      order: { created_at: "DESC" },
    });
  }
}
