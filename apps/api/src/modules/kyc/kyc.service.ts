import {
  Injectable,
  BadRequestException,
  NotFoundException,
} from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { ConfigService } from "@nestjs/config";
import { InjectPinoLogger, PinoLogger } from "nestjs-pino";
import axios from "axios";
import { KycStatus } from "@kaamwala/shared-types";

import { Worker } from "../workers/entities/worker.entity";

import { KycRequest, KycRequestStatus } from "./entities/kyc-request.entity";
import {
  HyperVergeSessionResponse,
  HyperVergeWebhookPayload,
} from "./interfaces/hyperverge.interface";
import { InitiateKycResponseDto, KycStatusResponseDto } from "./dto/kyc.dto";


const HYPERVERGE_BASE = "https://ind.idv.hyperverge.co/v1";

@Injectable()
export class KycService {
  constructor(
    @InjectRepository(KycRequest)
    private readonly kycRequestRepo: Repository<KycRequest>,
    @InjectRepository(Worker)
    private readonly workerRepo: Repository<Worker>,
    private readonly config: ConfigService,
    @InjectPinoLogger(KycService.name)
    private readonly logger: PinoLogger,
  ) {}

  // ── Initiate ─────────────────────────────────────────────────────────────

  async initiateKyc(userId: string): Promise<InitiateKycResponseDto> {
    const worker = await this.workerRepo.findOne({
      where: { user_id: userId },
    });
    if (!worker) {
      throw new NotFoundException(
        "Worker profile not found. Complete your profile before initiating KYC.",
      );
    }

    if (worker.kyc_status === KycStatus.APPROVED) {
      throw new BadRequestException("KYC is already approved");
    }

    if (worker.kyc_status === KycStatus.IN_REVIEW) {
      throw new BadRequestException(
        "KYC is already in review. You will be notified of the result.",
      );
    }

    const appId = this.config.get<string>("HYPERVERGE_APP_ID");
    const appKey = this.config.get<string>("HYPERVERGE_APP_KEY");

    let sdkToken: string;
    let transactionId: string;

    if (!appId || !appKey) {
      // Dev/test mode — return a placeholder token
      this.logger.warn(
        { workerId: worker.id },
        "HYPERVERGE credentials not set — using placeholder",
      );
      sdkToken = "dev_sdk_token_placeholder";
      transactionId = `dev_txn_${worker.id}`;
    } else {
      const response = await this.callHyperVergeCreateSession(
        appId,
        appKey,
        worker.id,
      );
      sdkToken = response.token;
      transactionId = response.transactionId;
    }

    const kycRequest = await this.kycRequestRepo.save(
      this.kycRequestRepo.create({
        worker_id: worker.id,
        provider: "hyperverge",
        provider_request_id: transactionId,
        status: KycRequestStatus.INITIATED,
      }),
    );

    this.logger.info(
      { workerId: worker.id, kycRequestId: kycRequest.id },
      "KYC initiated",
    );

    return { sdk_token: sdkToken, request_id: kycRequest.id };
  }

  async getStatus(userId: string): Promise<KycStatusResponseDto> {
    const worker = await this.workerRepo.findOne({
      where: { user_id: userId },
    });
    if (!worker) throw new NotFoundException("Worker profile not found");

    const latest = await this.kycRequestRepo.findOne({
      where: { worker_id: worker.id },
      order: { created_at: "DESC" },
    });
    if (!latest) throw new NotFoundException("No KYC request found");

    return {
      id: latest.id,
      status: latest.status,
      provider: latest.provider,
      created_at: latest.created_at,
      completed_at: latest.completed_at,
    };
  }

  // ── Webhook ───────────────────────────────────────────────────────────────

  /**
   * Called by BullMQ processor (or directly in dev) after webhook is received.
   * Must be idempotent — may be called multiple times for the same transactionId.
   */
  async processKycCallback(payload: HyperVergeWebhookPayload): Promise<void> {
    const request = await this.kycRequestRepo.findOne({
      where: { provider_request_id: payload.transactionId },
    });

    if (!request) {
      this.logger.error(
        { transactionId: payload.transactionId },
        "KYC callback for unknown transaction — possible replay attack or config issue",
      );
      return;
    }

    // Idempotency: skip if already processed
    if (
      request.status === KycRequestStatus.APPROVED ||
      request.status === KycRequestStatus.REJECTED
    ) {
      this.logger.warn(
        { requestId: request.id, status: request.status },
        "KYC callback received for already-processed request — skipping",
      );
      return;
    }

    const isPositive =
      payload.status === "auto_approved" || payload.status === "manual_review";

    // IN_REVIEW = passed auto-checks, awaiting ops manual approval
    // REJECTED  = failed auto-checks
    const newWorkerKycStatus = isPositive
      ? KycStatus.IN_REVIEW
      : KycStatus.REJECTED;
    const newRequestStatus = isPositive
      ? KycRequestStatus.PENDING
      : KycRequestStatus.REJECTED;

    // Save via entity object to avoid TypeORM's complex partial-update generics for JSONB columns
    request.status = newRequestStatus;
    request.result = payload as unknown as Record<string, unknown>;
    request.completed_at = new Date();
    await this.kycRequestRepo.save(request);

    await this.workerRepo.update(request.worker_id, {
      kyc_status: newWorkerKycStatus,
    });

    this.logger.info(
      {
        requestId: request.id,
        workerId: request.worker_id,
        newStatus: newWorkerKycStatus,
      },
      "KYC callback processed",
    );
  }

  // ── Admin: manual approve/reject ──────────────────────────────────────────

  async adminApproveKyc(workerId: string, adminId: string): Promise<void> {
    const worker = await this.workerRepo.findOne({ where: { id: workerId } });
    if (!worker) throw new NotFoundException("Worker not found");

    await this.workerRepo.update(workerId, {
      kyc_status: KycStatus.APPROVED,
      kyc_reviewed_at: new Date(),
    });

    this.logger.info({ workerId, adminId }, "KYC manually approved by admin");
  }

  async adminRejectKyc(
    workerId: string,
    adminId: string,
    reason: string,
  ): Promise<void> {
    const worker = await this.workerRepo.findOne({ where: { id: workerId } });
    if (!worker) throw new NotFoundException("Worker not found");

    await this.workerRepo.update(workerId, {
      kyc_status: KycStatus.REJECTED,
      kyc_reviewed_at: new Date(),
    });

    this.logger.info({ workerId, adminId, reason }, "KYC rejected by admin");
  }

  // ── Private helpers ───────────────────────────────────────────────────────

  private async callHyperVergeCreateSession(
    appId: string,
    appKey: string,
    workerId: string,
  ): Promise<HyperVergeSessionResponse> {
    const response = await axios.post<HyperVergeSessionResponse>(
      `${HYPERVERGE_BASE}/startUserSession`,
      {
        appId,
        appKey,
        workflowId: "aadhaar_selfie_match",
        transactionId: workerId,
      },
      { timeout: 10_000 },
    );
    return response.data;
  }
}
