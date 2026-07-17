import { Column, Entity, PrimaryGeneratedColumn } from "typeorm";

@Entity("categories")
export class Category {
  @PrimaryGeneratedColumn("uuid")
  id!: string;

  @Column({ type: "varchar", length: 50, unique: true })
  slug!: string;

  @Column({ type: "varchar", length: 100 })
  name_en!: string;

  @Column({ type: "varchar", length: 100, nullable: true, default: null })
  name_te!: string | null;

  @Column({ type: "varchar", length: 100, nullable: true, default: null })
  name_hi!: string | null;

  @Column({ type: "varchar", length: 50, nullable: true, default: null })
  icon!: string | null;

  @Column({ type: "boolean", default: true })
  is_active!: boolean;
}
