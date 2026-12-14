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

export enum ListingStatus {
  DRAFT = 'draft',
  PUBLISHED = 'published',
  PAUSED = 'paused',
  CLOSED = 'closed',
}

@Entity({ name: 'crop_listings' })
export class CropListing {
  @PrimaryGeneratedColumn({ unsigned: true })
  id: number;

  @Column({ name: 'farmer_id', type: 'int', unsigned: true })
  farmerId: number;

  @Column({ name: 'crop_id', type: 'int', unsigned: true })
  cropId: number;

  @Column({ name: 'unit_id', type: 'int', unsigned: true })
  unitId: number;

  @Column({ type: 'decimal', precision: 12, scale: 2 })
  quantity: string;

  @Column({
    name: 'available_quantity',
    type: 'decimal',
    precision: 12,
    scale: 2,
  })
  availableQuantity: string;

  @Column({ type: 'varchar', length: 40, default: 'Standard' })
  grade: string;

  @Column({ name: 'expected_price', type: 'decimal', precision: 12, scale: 2 })
  expectedPrice: string;

  @Column({ type: 'varchar', length: 150 })
  location: string;

  @Column({ name: 'available_from', type: 'date', nullable: true })
  availableFrom: string | null;

  @Column({ type: 'varchar', length: 500, nullable: true })
  description: string | null;

  @Column({ name: 'photo_urls', type: 'json', nullable: true })
  photoUrls: string[] | null;

  @Column({ name: 'view_count', type: 'int', unsigned: true, default: 0 })
  viewCount: number;

  @Column({
    type: 'enum',
    enum: ListingStatus,
    default: ListingStatus.PUBLISHED,
  })
  status: ListingStatus;

  @ManyToOne(() => User, { onDelete: 'RESTRICT' })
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
