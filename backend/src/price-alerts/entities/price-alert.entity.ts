import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Crop } from '../../crops/entities/crop.entity';
import { Mandi } from '../../mandis/entities/mandi.entity';
import { User } from '../../users/entities/user.entity';

export enum PriceAlertCondition {
  ABOVE = 'above',
  BELOW = 'below',
}

@Entity({ name: 'price_alerts' })
export class PriceAlert {
  @PrimaryGeneratedColumn({ type: 'int', unsigned: true })
  id!: number;

  @Column({ name: 'user_id', type: 'int', unsigned: true })
  userId!: number;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user!: User;

  @Column({ name: 'crop_id', type: 'int', unsigned: true })
  cropId!: number;

  @ManyToOne(() => Crop, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'crop_id' })
  crop!: Crop;

  @Column({ name: 'mandi_id', type: 'int', unsigned: true, nullable: true })
  mandiId!: number | null;

  @ManyToOne(() => Mandi, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'mandi_id' })
  mandi!: Mandi | null;

  @Column({
    name: 'condition_type',
    type: 'enum',
    enum: PriceAlertCondition,
    default: PriceAlertCondition.ABOVE,
  })
  conditionType!: PriceAlertCondition;

  @Column({ name: 'unit_code', type: 'varchar', length: 30, default: 'maund' })
  unitCode!: string;

  @Column({ name: 'target_price', type: 'decimal', precision: 12, scale: 2 })
  targetPrice!: string;

  @Column({
    name: 'target_price_per_kg',
    type: 'decimal',
    precision: 12,
    scale: 4,
  })
  targetPricePerKg!: string;

  @Column({ type: 'boolean', default: true })
  active!: boolean;

  @Column({ name: 'last_triggered_at', type: 'datetime', precision: 6, nullable: true })
  lastTriggeredAt!: Date | null;

  @CreateDateColumn({ name: 'created_at', type: 'datetime', precision: 6 })
  createdAt!: Date;
}
