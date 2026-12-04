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
import { Mandi } from '../../mandis/entities/mandi.entity';
import { User } from '../../users/entities/user.entity';

export enum PriceObservationStatus {
  PENDING = 'pending',
  VERIFIED = 'verified',
  REJECTED = 'rejected',
  FLAGGED = 'flagged',
}

@Entity({ name: 'market_prices' })
export class MarketPrice {
  @PrimaryGeneratedColumn({ unsigned: true })
  id: number;

  @Column({ name: 'crop_id', type: 'int', unsigned: true })
  cropId: number;

  @Column({ name: 'mandi_id', type: 'int', unsigned: true })
  mandiId: number;

  @Column({ name: 'unit_id', type: 'int', unsigned: true })
  unitId: number;

  @Column({ type: 'varchar', length: 40, default: 'Standard' })
  grade: string;

  @Column({ type: 'decimal', precision: 12, scale: 2 })
  price: string;

  @Column({
    name: 'normalized_price_per_kg',
    type: 'decimal',
    precision: 12,
    scale: 4,
  })
  normalizedPricePerKg: string;

  @Column({ name: 'observed_at', type: 'datetime', precision: 6 })
  observedAt: Date;

  @Column({ type: 'varchar', length: 150 })
  source: string;

  @Column({
    type: 'enum',
    enum: PriceObservationStatus,
    default: PriceObservationStatus.PENDING,
  })
  status: PriceObservationStatus;

  @Column({ name: 'entered_by', type: 'int', unsigned: true })
  enteredById: number;

  @Column({ name: 'reviewed_by', type: 'int', unsigned: true, nullable: true })
  reviewedById: number | null;

  @Column({
    name: 'reviewed_at',
    type: 'datetime',
    precision: 6,
    nullable: true,
  })
  reviewedAt: Date | null;

  @Column({ name: 'review_note', type: 'varchar', length: 255, nullable: true })
  reviewNote: string | null;

  @Column({ name: 'is_sample_data', type: 'boolean', default: false })
  isSampleData: boolean;

  @ManyToOne(() => Crop, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'crop_id' })
  crop: Crop;

  @ManyToOne(() => Mandi, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'mandi_id' })
  mandi: Mandi;

  @ManyToOne(() => CropUnit, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'unit_id' })
  unit: CropUnit;

  @ManyToOne(() => User, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'entered_by' })
  enteredBy: User;

  @ManyToOne(() => User, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'reviewed_by' })
  reviewedBy: User | null;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
