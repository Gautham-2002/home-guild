import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  RelationId,
} from "typeorm";

import { Worker } from "../../workers/entities/worker.entity";

export enum KycRequestStatus {
  INITIATED = "initiated",
  PENDING = "pending",
  APPROVED = "approved",
  REJECTED = "rejected",
  EXPIRED = "expired",
}

@Entity("kyc_requests")
export class KycRequest {
  @PrimaryGeneratedColumn("uuid")
  id!: string;

  @ManyToOne(() => Worker, { onDelete: "CASCADE" })
  @JoinColumn({ name: "worker_id" })
  worker!: Worker;

  @RelationId((k: KycRequest) => k.worker)
  @Column({ type: "uuid" })
  worker_id!: string;

  @Column({ type: "varchar", length: 20, default: "hyperverge" })
  provider!: string;

  @Column({ type: "varchar", length: 100, nullable: true, default: null })
  provider_request_id!: string | null;

  @Column({
    type: "varchar",
    length: 20,
    default: KycRequestStatus.INITIATED,
  })
  status!: KycRequestStatus;

  @Column({ type: "jsonb", nullable: true, default: null })
  result!: Record<string, unknown> | null;

  @Column({ type: "varchar", length: 500, nullable: true, default: null })
  selfie_s3_key!: string | null;

  @Column({ type: "varchar", length: 500, nullable: true, default: null })
  doc_s3_key!: string | null;

  @CreateDateColumn({ type: "timestamptz" })
  created_at!: Date;

  @Column({ type: "timestamptz", nullable: true, default: null })
  completed_at!: Date | null;
}
