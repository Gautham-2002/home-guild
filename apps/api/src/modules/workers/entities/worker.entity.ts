import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  RelationId,
  UpdateDateColumn,
} from "typeorm";
import { KycStatus } from "@kaamwala/shared-types";

import { User } from "../../auth/entities/user.entity";

import { WorkerCategory } from "./worker-category.entity";
import { WorkerPortfolioPhoto } from "./worker-portfolio-photo.entity";

@Entity("workers")
export class Worker {
  @PrimaryGeneratedColumn("uuid")
  id!: string;

  @ManyToOne(() => User, { onDelete: "RESTRICT" })
  @JoinColumn({ name: "user_id" })
  user!: User;

  @RelationId((w: Worker) => w.user)
  @Column({ type: "uuid" })
  user_id!: string;

  // KYC
  @Column({ type: "varchar", length: 20, default: KycStatus.PENDING })
  kyc_status!: KycStatus;

  @Column({ type: "varchar", length: 4, nullable: true, default: null })
  aadhaar_last4!: string | null;

  @Column({ type: "varchar", length: 100, nullable: true, default: null })
  kyc_provider_ref!: string | null;

  @Column({ type: "timestamptz", nullable: true, default: null })
  kyc_reviewed_at!: Date | null;

  // Profile
  @Column({ type: "text", nullable: true, default: null })
  bio!: string | null;

  @Column({ type: "smallint", nullable: true, default: null })
  years_experience!: number | null;

  @Column({ type: "smallint", default: 10 })
  service_radius_km!: number;

  @Column({
    type: "decimal",
    precision: 9,
    scale: 6,
    nullable: true,
    default: null,
  })
  home_lat!: string | null;

  @Column({
    type: "decimal",
    precision: 9,
    scale: 6,
    nullable: true,
    default: null,
  })
  home_lng!: string | null;

  @Column({ type: "varchar", length: 50, nullable: true, default: null })
  city!: string | null;

  // Availability
  @Column({ type: "time", nullable: true, default: null })
  available_from!: string | null;

  @Column({ type: "time", nullable: true, default: null })
  available_to!: string | null;

  // Stored as postgres int2[] — read back as number[]
  @Column({ type: "smallint", array: true, default: "{1,2,3,4,5,6}" })
  available_days!: number[];

  // Denormalised metrics (updated by service layer after job completion/review)
  @Column({ type: "int", default: 0 })
  total_jobs_completed!: number;

  @Column({
    type: "decimal",
    precision: 3,
    scale: 2,
    nullable: true,
    default: null,
  })
  avg_rating!: string | null;

  @Column({ type: "int", default: 0 })
  total_reviews!: number;

  @Column({
    type: "decimal",
    precision: 5,
    scale: 2,
    nullable: true,
    default: null,
  })
  response_rate!: string | null;

  @Column({ type: "boolean", default: true })
  is_available!: boolean;

  @OneToMany(() => WorkerCategory, (wc) => wc.worker, { cascade: true })
  categories!: WorkerCategory[];

  @OneToMany(() => WorkerPortfolioPhoto, (p) => p.worker, { cascade: true })
  portfolio_photos!: WorkerPortfolioPhoto[];

  @CreateDateColumn({ type: "timestamptz" })
  created_at!: Date;

  @UpdateDateColumn({ type: "timestamptz" })
  updated_at!: Date;
}
