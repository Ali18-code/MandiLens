import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { User } from '../../users/entities/user.entity';
import { Offer } from './offer.entity';

@Entity({ name: 'offer_events' })
export class OfferEvent {
  @PrimaryGeneratedColumn({ unsigned: true })
  id: number;

  @Column({ name: 'offer_id', type: 'int', unsigned: true })
  offerId: number;

  @Column({ name: 'actor_id', type: 'int', unsigned: true })
  actorId: number;

  @Column({ name: 'old_status', type: 'varchar', length: 30, nullable: true })
  oldStatus: string | null;

  @Column({ name: 'new_status', type: 'varchar', length: 30 })
  newStatus: string;

  @Column({
    name: 'offered_price',
    type: 'decimal',
    precision: 12,
    scale: 2,
    nullable: true,
  })
  offeredPrice: string | null;

  @Column({ type: 'decimal', precision: 12, scale: 2, nullable: true })
  quantity: string | null;

  @Column({ type: 'varchar', length: 300, nullable: true })
  note: string | null;

  @ManyToOne(() => Offer, (offer) => offer.events, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'offer_id' })
  offer: Offer;

  @ManyToOne(() => User, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'actor_id' })
  actor: User;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}
