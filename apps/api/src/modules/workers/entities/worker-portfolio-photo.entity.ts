import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  RelationId,
} from "typeorm";

import { Worker } from "./worker.entity";
import { Category } from "./category.entity";

@Entity("worker_portfolio_photos")
export class WorkerPortfolioPhoto {
  @PrimaryGeneratedColumn("uuid")
  id!: string;

  @ManyToOne(() => Worker, (w) => w.portfolio_photos, { onDelete: "CASCADE" })
  @JoinColumn({ name: "worker_id" })
  worker!: Worker;

  @RelationId((p: WorkerPortfolioPhoto) => p.worker)
  @Column({ type: "uuid" })
  worker_id!: string;

  @Column({ type: "varchar", length: 500 })
  s3_key!: string;

  @Column({ type: "varchar", length: 500, nullable: true, default: null })
  thumbnail_key!: string | null;

  @Column({ type: "text", nullable: true, default: null })
  caption!: string | null;

  @ManyToOne(() => Category, { nullable: true, onDelete: "SET NULL" })
  @JoinColumn({ name: "category_id" })
  category!: Category | null;

  @RelationId((p: WorkerPortfolioPhoto) => p.category)
  @Column({ type: "uuid", nullable: true, default: null })
  category_id!: string | null;

  @Column({ type: "smallint", default: 0 })
  sort_order!: number;

  @CreateDateColumn({ type: "timestamptz" })
  created_at!: Date;
}
