import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { User } from '../../users/entities/user.entity';

export type DisputeTargetType = 'listing' | 'offer' | 'user';
export type DisputeStatus = 'open' | 'investigating' | 'resolved' | 'dismissed';

@Entity({ name: 'reports_disputes' })
export class DisputeReport {
  @PrimaryGeneratedColumn({ unsigned: true })
  id: number;

  @Column({ name: 'reporter_id', type: 'int', unsigned: true })
  reporterId: number;

  @Column({
    name: 'target_type',
    type: 'enum',
    enum: ['listing', 'offer', 'user'],
  })
  targetType: DisputeTargetType;

  @Column({ name: 'target_id', type: 'int', unsigned: true })
  targetId: number;

  @Column({ type: 'varchar', length: 120 })
  reason: string;

  @Column({ type: 'varchar', length: 600, nullable: true })
  details: string | null;

  @Column({
    type: 'enum',
    enum: ['open', 'investigating', 'resolved', 'dismissed'],
    default: 'open',
  })
  status: DisputeStatus;

  @Column({ name: 'admin_note', type: 'varchar', length: 400, nullable: true })
  adminNote: string | null;

  @Column({ name: 'resolved_by', type: 'int', unsigned: true, nullable: true })
  resolvedById: number | null;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'reporter_id' })
  reporter: User;

  @ManyToOne(() => User, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'resolved_by' })
  resolvedBy: User | null;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
