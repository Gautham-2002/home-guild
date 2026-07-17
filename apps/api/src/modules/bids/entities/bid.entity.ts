import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  RelationId,
  Unique,
  UpdateDateColumn,
} from "typeorm";
import { BidStatus } from "@kaamwala/shared-types";

import { Job } from "../../jobs/entities/job.entity";
import { Worker } from "../../workers/entities/worker.entity";

@Entity("bids")
@Unique(["job_id", "worker_id"])
export class Bid {
  @PrimaryGeneratedColumn("uuid")
  id!: string;

  @ManyToOne(() => Job, { onDelete: "RESTRICT" })
  @JoinColumn({ name: "job_id" })
  job!: Job;

  @RelationId((b: Bid) => b.job)
  @Column({ type: "uuid" })
  job_id!: string;

  @ManyToOne(() => Worker, { onDelete: "RESTRICT" })
  @JoinColumn({ name: "worker_id" })
  worker!: Worker;

  @RelationId((b: Bid) => b.worker)
  @Column({ type: "uuid" })
  worker_id!: string;

  @Column({ type: "decimal", precision: 10, scale: 2 })
  amount!: string;

  @Column({ type: "varchar", length: 200, nullable: true, default: null })
  note!: string | null;

  @Column({ type: "varchar", length: 20, default: BidStatus.PENDING })
  status!: BidStatus;

  @Column({ type: "smallint", nullable: true, default: null })
  eta_minutes!: number | null;

  @CreateDateColumn({ type: "timestamptz" })
  created_at!: Date;

  @UpdateDateColumn({ type: "timestamptz" })
  updated_at!: Date;
}
