import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  Unique,
  UpdateDateColumn,
} from 'typeorm';
import { Crop } from './crop.entity';

@Entity({ name: 'crop_units' })
@Unique('uq_crop_units_crop_code', ['cropId', 'unitCode'])
export class CropUnit {
  @PrimaryGeneratedColumn({ unsigned: true })
  id: number;

  @Column({ name: 'crop_id', type: 'int', unsigned: true })
  cropId: number;

  @Column({ name: 'unit_code', type: 'varchar', length: 40 })
  unitCode: string;

  @Column({ name: 'unit_label', type: 'varchar', length: 80 })
  unitLabel: string;

  @Column({
    name: 'base_unit_factor',
    type: 'decimal',
    precision: 12,
    scale: 4,
  })
  baseUnitFactor: string;

  @ManyToOne(() => Crop, (crop) => crop.units, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'crop_id' })
  crop: Crop;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
