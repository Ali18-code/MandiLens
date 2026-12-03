import {
  Column,
  CreateDateColumn,
  Entity,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { CropUnit } from './crop-unit.entity';

@Entity({ name: 'crops' })
export class Crop {
  @PrimaryGeneratedColumn({ unsigned: true })
  id: number;

  @Column({ name: 'name_en', type: 'varchar', length: 120, unique: true })
  nameEn: string;

  @Column({ name: 'name_ur', type: 'varchar', length: 120, nullable: true })
  nameUr: string | null;

  @Column({ type: 'varchar', length: 80 })
  category: string;

  @Column({ type: 'boolean', default: true })
  active: boolean;

  @OneToMany(() => CropUnit, (unit) => unit.crop)
  units: CropUnit[];

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
