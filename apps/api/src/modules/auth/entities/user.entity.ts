import {
  Column,
  CreateDateColumn,
  DeleteDateColumn,
  Entity,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from "typeorm";
import { UserRole, Language } from "@kaamwala/shared-types";

@Entity("users")
export class User {
  @PrimaryGeneratedColumn("uuid")
  id!: string;

  @Column({ type: "varchar", length: 15, unique: true })
  phone!: string;

  @Column({ type: "varchar", length: 20, default: UserRole.CUSTOMER })
  role!: UserRole;

  // Union types (string | null) require explicit `type` — otherwise reflect-metadata
  // resolves to `Object` which TypeORM cannot map to a Postgres column.
  @Column({ type: "varchar", length: 100, nullable: true, default: null })
  name!: string | null;

  @Column({ type: "varchar", nullable: true, default: null })
  fcm_token!: string | null;

  @Column({ type: "varchar", length: 5, default: Language.EN })
  language!: string;

  @Column({ type: "boolean", default: true })
  is_active!: boolean;

  @Column({ type: "timestamptz", nullable: true, default: null })
  last_login_at!: Date | null;

  @CreateDateColumn({ type: "timestamptz" })
  created_at!: Date;

  @UpdateDateColumn({ type: "timestamptz" })
  updated_at!: Date;

  @DeleteDateColumn({ type: "timestamptz", nullable: true })
  deleted_at!: Date | null;
}
