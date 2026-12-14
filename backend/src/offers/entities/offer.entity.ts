import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { CropListing } from '../../listings/entities/crop-listing.entity';
import { User } from '../../users/entities/user.entity';
import { OfferEvent } from './offer-event.entity';

export enum OfferStatus {
  SUBMITTED = 'submitted',
  COUNTERED = 'countered',
  ACCEPTED = 'accepted',
  COMPLETED = 'completed',
  REJECTED = 'rejected',
  WITHDRAWN = 'withdrawn',
  EXPIRED = 'expired',
}

@Entity({ name: 'offers' })
export class Offer {
  @PrimaryGeneratedColumn({ unsigned: true })
  id: number;

  @Column({ name: 'listing_id', type: 'int', unsigned: true })
  listingId: number;

  @Column({ name: 'buyer_id', type: 'int', unsigned: true })
  buyerId: number;

  @Column({ type: 'decimal', precision: 12, scale: 2 })
  quantity: string;

  @Column({ name: 'offered_price', type: 'decimal', precision: 12, scale: 2 })
  offeredPrice: string;

  @Column({ name: 'valid_until', type: 'datetime', precision: 6 })
  validUntil: Date;

  @Column({ type: 'varchar', length: 300, nullable: true })
  note: string | null;

  @Column({
    type: 'enum',
    enum: OfferStatus,
    default: OfferStatus.SUBMITTED,
  })
  status: OfferStatus;

  @Column({ name: 'last_action_by', type: 'int', unsigned: true })
  lastActionById: number;

  @Column({ name: 'completed_at', type: 'datetime', precision: 6, nullable: true })
  completedAt: Date | null;

  @ManyToOne(() => CropListing, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'listing_id' })
  listing: CropListing;

  @ManyToOne(() => User, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'buyer_id' })
  buyer: User;

  @OneToMany(() => OfferEvent, (event) => event.offer)
  events: OfferEvent[];

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
