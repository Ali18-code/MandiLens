import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  Unique,
  UpdateDateColumn,
} from 'typeorm';
import { Mandi } from '../../mandis/entities/mandi.entity';

@Entity({ name: 'transport_estimates' })
@Unique('uq_transport_origin_mandi', ['originLabel', 'mandiId'])
export class TransportEstimate {
  @PrimaryGeneratedColumn({ unsigned: true })
  id: number;

  @Column({ name: 'origin_label', type: 'varchar', length: 100 })
  originLabel: string;

  @Column({ name: 'mandi_id', type: 'int', unsigned: true })
  mandiId: number;

  @Column({ name: 'distance_km', type: 'decimal', precision: 8, scale: 2 })
  distanceKm: string;

  @Column({ name: 'estimated_cost', type: 'decimal', precision: 12, scale: 2 })
  estimatedCost: string;

  @ManyToOne(() => Mandi, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'mandi_id' })
  mandi: Mandi;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
