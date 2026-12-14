import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { CropUnit } from '../../crops/entities/crop-unit.entity';
import { Crop } from '../../crops/entities/crop.entity';
import { User } from '../../users/entities/user.entity';

@Entity({ name: 'farm_inventory' })
export class FarmInventory {
  @PrimaryGeneratedColumn({ unsigned: true })
  id: number;

  @Column({ name: 'farmer_id', type: 'int', unsigned: true })
  farmerId: number;

  @Column({ name: 'crop_id', type: 'int', unsigned: true })
  cropId: number;

  @Column({ name: 'unit_id', type: 'int', unsigned: true })
  unitId: number;

  @Column({ type: 'varchar', length: 40, default: 'A' })
  grade: string;

  @Column({ name: 'total_quantity', type: 'decimal', precision: 12, scale: 2 })
  totalQuantity: string;

  @Column({
    name: 'sold_quantity',
    type: 'decimal',
    precision: 12,
    scale: 2,
    default: '0.00',
  })
  soldQuantity: string;

  @Column({ name: 'harvest_date', type: 'date', nullable: true })
  harvestDate: string | null;

  @Column({ name: 'expected_sell_date', type: 'date', nullable: true })
  expectedSellDate: string | null;

  @Column({ name: 'storage_note', type: 'varchar', length: 300, nullable: true })
  storageNote: string | null;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'farmer_id' })
  farmer: User;

  @ManyToOne(() => Crop, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'crop_id' })
  crop: Crop;

  @ManyToOne(() => CropUnit, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'unit_id' })
  unit: CropUnit;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
