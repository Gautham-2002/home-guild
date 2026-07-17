import {
  Column,
  CreateDateColumn,
  DeleteDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  RelationId,
  UpdateDateColumn,
} from "typeorm";
import { JobStatus, Urgency, PreferredTime } from "@kaamwala/shared-types";

import { Customer } from "../../customers/entities/customer.entity";
import { Category } from "../../workers/entities/category.entity";

@Entity("jobs")
export class Job {
  @PrimaryGeneratedColumn("uuid")
  id!: string;

  @ManyToOne(() => Customer, { onDelete: "RESTRICT" })
  @JoinColumn({ name: "customer_id" })
  customer!: Customer;

  @RelationId((j: Job) => j.customer)
  @Column({ type: "uuid" })
  customer_id!: string;

  @ManyToOne(() => Category, { onDelete: "RESTRICT" })
  @JoinColumn({ name: "category_id" })
  category!: Category;

  @RelationId((j: Job) => j.category)
  @Column({ type: "uuid" })
  category_id!: string;

  @Column({ type: "varchar", length: 200, nullable: true, default: null })
  title!: string | null;

  @Column({ type: "text" })
  description!: string;

  @Column({ type: "text", array: true, nullable: true, default: null })
  photo_keys!: string[] | null;

  @Column({
    type: "decimal",
    precision: 10,
    scale: 2,
    nullable: true,
    default: null,
  })
  budget_min!: string | null;

  @Column({
    type: "decimal",
    precision: 10,
    scale: 2,
    nullable: true,
    default: null,
  })
  budget_max!: string | null;

  @Column({ type: "varchar", length: 20, default: Urgency.FLEXIBLE })
  urgency!: Urgency;

  // Location
  @Column({ type: "text" })
  address_text!: string;

  @Column({ type: "varchar", length: 100, nullable: true, default: null })
  locality!: string | null;

  @Column({ type: "varchar", length: 10, nullable: true, default: null })
  pincode!: string | null;

  @Column({ type: "decimal", precision: 9, scale: 6 })
  lat!: string;

  @Column({ type: "decimal", precision: 9, scale: 6 })
  lng!: string;

  // Scheduling
  @Column({ type: "date", nullable: true, default: null })
  preferred_date!: string | null;

  @Column({ type: "varchar", length: 20, nullable: true, default: null })
  preferred_time!: PreferredTime | null;

  // State machine
  @Column({ type: "varchar", length: 20, default: JobStatus.POSTED })
  status!: JobStatus;

  @Column({ type: "uuid", nullable: true, default: null })
  accepted_bid_id!: string | null;

  @Column({ type: "timestamptz", default: () => "NOW() + INTERVAL '24 hours'" })
  expires_at!: Date;

  // Timestamps set by state transitions
  @Column({ type: "timestamptz", nullable: true, default: null })
  matched_at!: Date | null;

  @Column({ type: "timestamptz", nullable: true, default: null })
  started_at!: Date | null;

  @Column({ type: "timestamptz", nullable: true, default: null })
  completed_at!: Date | null;

  @CreateDateColumn({ type: "timestamptz" })
  created_at!: Date;

  @UpdateDateColumn({ type: "timestamptz" })
  updated_at!: Date;

  @DeleteDateColumn({ type: "timestamptz", nullable: true })
  deleted_at!: Date | null;
}
