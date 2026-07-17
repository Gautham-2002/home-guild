import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryColumn,
  RelationId,
} from "typeorm";

import { Worker } from "./worker.entity";
import { Category } from "./category.entity";

@Entity("worker_categories")
export class WorkerCategory {
  @PrimaryColumn({ type: "uuid" })
  worker_id!: string;

  @PrimaryColumn({ type: "uuid" })
  category_id!: string;

  @ManyToOne(() => Worker, (w) => w.categories, { onDelete: "CASCADE" })
  @JoinColumn({ name: "worker_id" })
  worker!: Worker;

  @ManyToOne(() => Category, { onDelete: "RESTRICT" })
  @JoinColumn({ name: "category_id" })
  category!: Category;

  @RelationId((wc: WorkerCategory) => wc.category)
  readonly _category_id!: string;

  @Column({
    type: "decimal",
    precision: 10,
    scale: 2,
    nullable: true,
    default: null,
  })
  hourly_rate!: string | null;

  @Column({ type: "jsonb", nullable: true, default: null })
  fixed_rates!: Record<string, number> | null;
}
