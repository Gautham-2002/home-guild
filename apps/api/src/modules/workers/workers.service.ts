import {
  Injectable,
  NotFoundException,
  ForbiddenException,
} from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { InjectPinoLogger, PinoLogger } from "nestjs-pino";
import {
  S3Client,
  PutObjectCommand,
  DeleteObjectCommand,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { ConfigService } from "@nestjs/config";
import { v4 as uuidv4 } from "uuid";
import { UserRole } from "@kaamwala/shared-types";

import { User } from "../auth/entities/user.entity";

import { Worker } from "./entities/worker.entity";
import { Category } from "./entities/category.entity";
import { WorkerCategory } from "./entities/worker-category.entity";
import { WorkerPortfolioPhoto } from "./entities/worker-portfolio-photo.entity";
import { UpdateWorkerProfileDto } from "./dto/update-worker-profile.dto";
import { UpdateCategoriesDto } from "./dto/update-categories.dto";
import {
  ConfirmPhotoDto,
  PhotoUploadRequestDto,
  PhotoUploadResponseDto,
} from "./dto/photo-upload.dto";


const PHOTO_TTL_SECONDS = 900; // 15 minutes for presigned URL
const MAX_PORTFOLIO_PHOTOS = 20;

@Injectable()
export class WorkersService {
  constructor(
    @InjectRepository(Worker)
    private readonly workerRepo: Repository<Worker>,
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
    @InjectRepository(Category)
    private readonly categoryRepo: Repository<Category>,
    @InjectRepository(WorkerCategory)
    private readonly workerCategoryRepo: Repository<WorkerCategory>,
    @InjectRepository(WorkerPortfolioPhoto)
    private readonly photoRepo: Repository<WorkerPortfolioPhoto>,
    private readonly config: ConfigService,
    @InjectPinoLogger(WorkersService.name)
    private readonly logger: PinoLogger,
  ) {}

  // Lazy S3 client — constructed on first use so missing AWS creds don't crash startup in dev
  private get s3(): S3Client {
    return new S3Client({
      region: this.config.get<string>("AWS_REGION") ?? "ap-south-1",
    });
  }

  private get bucket(): string {
    const b = this.config.get<string>("S3_BUCKET");
    if (!b) throw new Error("S3_BUCKET env var is not configured");
    return b;
  }

  // ── Profile ──────────────────────────────────────────────────────────────

  async getProfile(userId: string): Promise<Worker> {
    const worker = await this.workerRepo.findOne({
      where: { user_id: userId },
      relations: ["categories", "categories.category", "portfolio_photos"],
    });
    if (!worker) throw new NotFoundException("Worker profile not found");
    return worker;
  }

  async getPublicProfile(workerId: string): Promise<Worker> {
    const worker = await this.workerRepo.findOne({
      where: { id: workerId },
      relations: ["categories", "categories.category", "portfolio_photos"],
    });
    if (!worker) throw new NotFoundException("Worker not found");
    return worker;
  }

  async createOrUpdateProfile(
    userId: string,
    dto: UpdateWorkerProfileDto,
  ): Promise<Worker> {
    let worker = await this.workerRepo.findOne({ where: { user_id: userId } });

    if (!worker) {
      // Upsert user role to worker on first profile creation
      await this.userRepo.update(userId, { role: UserRole.WORKER });
      worker = this.workerRepo.create({ user_id: userId });
      this.logger.info({ userId }, "New worker profile created");
    }

    // Only update fields that were provided
    if (dto.bio !== undefined) worker.bio = dto.bio;
    if (dto.years_experience !== undefined)
      worker.years_experience = dto.years_experience;
    if (dto.city !== undefined) worker.city = dto.city;
    if (dto.service_radius_km !== undefined)
      worker.service_radius_km = dto.service_radius_km;
    // TypeORM stores DECIMAL as string; convert numbers for proper storage
    if (dto.home_lat !== undefined) worker.home_lat = String(dto.home_lat);
    if (dto.home_lng !== undefined) worker.home_lng = String(dto.home_lng);
    if (dto.available_from !== undefined)
      worker.available_from = dto.available_from;
    if (dto.available_to !== undefined) worker.available_to = dto.available_to;
    if (dto.available_days !== undefined)
      worker.available_days = dto.available_days;
    if (dto.is_available !== undefined) worker.is_available = dto.is_available;

    return this.workerRepo.save(worker);
  }

  // ── Categories ───────────────────────────────────────────────────────────

  async updateCategories(
    userId: string,
    dto: UpdateCategoriesDto,
  ): Promise<WorkerCategory[]> {
    const worker = await this.requireWorker(userId);

    // Validate that all category_ids exist
    if (dto.categories.length > 0) {
      const ids = dto.categories.map((c) => c.category_id);
      const found = await this.categoryRepo
        .createQueryBuilder("c")
        .where("c.id IN (:...ids)", { ids })
        .andWhere("c.is_active = true")
        .getMany();

      if (found.length !== ids.length) {
        throw new NotFoundException(
          "One or more category IDs are invalid or inactive",
        );
      }
    }

    // Full replacement — delete all, then insert new
    await this.workerCategoryRepo.delete({ worker_id: worker.id });

    if (dto.categories.length === 0) return [];

    const records = dto.categories.map((c) =>
      this.workerCategoryRepo.create({
        worker_id: worker.id,
        category_id: c.category_id,
        hourly_rate: c.hourly_rate !== undefined ? String(c.hourly_rate) : null,
        fixed_rates: c.fixed_rates ?? null,
      }),
    );

    return this.workerCategoryRepo.save(records);
  }

  async listCategories(): Promise<Category[]> {
    return this.categoryRepo.find({
      where: { is_active: true },
      order: { name_en: "ASC" },
    });
  }

  // ── Portfolio Photos ──────────────────────────────────────────────────────

  async requestPhotoUpload(
    userId: string,
    dto: PhotoUploadRequestDto,
  ): Promise<PhotoUploadResponseDto> {
    const worker = await this.requireWorker(userId);

    const count = await this.photoRepo.count({
      where: { worker_id: worker.id },
    });
    if (count >= MAX_PORTFOLIO_PHOTOS) {
      throw new ForbiddenException(
        `Maximum ${MAX_PORTFOLIO_PHOTOS} portfolio photos allowed`,
      );
    }

    const ext = dto.content_type.split("/")[1] ?? "jpg";
    const s3Key = `workers/${worker.id}/portfolio/${uuidv4()}.${ext}`;

    const cmd = new PutObjectCommand({
      Bucket: this.bucket,
      Key: s3Key,
      ContentType: dto.content_type,
    });

    const uploadUrl = await getSignedUrl(this.s3, cmd, {
      expiresIn: PHOTO_TTL_SECONDS,
    });

    const expiresAt = new Date(
      Date.now() + PHOTO_TTL_SECONDS * 1000,
    ).toISOString();

    this.logger.info({ workerId: worker.id, s3Key }, "Photo upload URL issued");

    return { upload_url: uploadUrl, s3_key: s3Key, expires_at: expiresAt };
  }

  async confirmPhoto(
    userId: string,
    dto: ConfirmPhotoDto,
  ): Promise<WorkerPortfolioPhoto> {
    const worker = await this.requireWorker(userId);

    // Prevent confirming someone else's key
    if (!dto.s3_key.startsWith(`workers/${worker.id}/portfolio/`)) {
      throw new ForbiddenException("s3_key does not belong to this worker");
    }

    const photo = this.photoRepo.create({
      worker_id: worker.id,
      s3_key: dto.s3_key,
      caption: dto.caption ?? null,
      category_id: dto.category_id ?? null,
    });

    return this.photoRepo.save(photo);
  }

  async deletePhoto(userId: string, photoId: string): Promise<void> {
    const worker = await this.requireWorker(userId);
    const photo = await this.photoRepo.findOne({
      where: { id: photoId, worker_id: worker.id },
    });

    if (!photo) throw new NotFoundException("Photo not found");

    await this.photoRepo.remove(photo);

    // Best-effort S3 deletion — don't fail the request if S3 call fails
    try {
      await this.s3.send(
        new DeleteObjectCommand({ Bucket: this.bucket, Key: photo.s3_key }),
      );
    } catch (err) {
      this.logger.warn(
        { photoId, err },
        "S3 object deletion failed (non-fatal)",
      );
    }
  }

  // ── Helpers ───────────────────────────────────────────────────────────────

  /** Retrieve worker record by userId, throw 404 if not found. */
  async requireWorker(userId: string): Promise<Worker> {
    const worker = await this.workerRepo.findOne({
      where: { user_id: userId },
    });
    if (!worker) {
      throw new NotFoundException(
        "Worker profile not found. Call PUT /v1/workers/me/profile first.",
      );
    }
    return worker;
  }
}
