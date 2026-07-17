import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  RelationId,
  UpdateDateColumn,
} from "typeorm";

import { User } from "../../auth/entities/user.entity";

@Entity("customers")
export class Customer {
  @PrimaryGeneratedColumn("uuid")
  id!: string;

  @ManyToOne(() => User, { onDelete: "RESTRICT" })
  @JoinColumn({ name: "user_id" })
  user!: User;

  @RelationId((c: Customer) => c.user)
  @Column({ type: "uuid", unique: true })
  user_id!: string;

  @Column({ type: "varchar", length: 50, nullable: true, default: null })
  city!: string | null;

  @Column({ type: "varchar", length: 10, nullable: true, default: null })
  pincode!: string | null;

  @Column({
    type: "decimal",
    precision: 9,
    scale: 6,
    nullable: true,
    default: null,
  })
  default_lat!: string | null;

  @Column({
    type: "decimal",
    precision: 9,
    scale: 6,
    nullable: true,
    default: null,
  })
  default_lng!: string | null;

  @Column({ type: "text", nullable: true, default: null })
  address_text!: string | null;

  @CreateDateColumn({ type: "timestamptz" })
  created_at!: Date;

  @UpdateDateColumn({ type: "timestamptz" })
  updated_at!: Date;
}
