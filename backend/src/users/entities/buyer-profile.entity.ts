import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  OneToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { VerificationStatus } from '../../common/enums/user.enums';
import { User } from './user.entity';

@Entity({ name: 'buyer_profiles' })
export class BuyerProfile {
  @PrimaryGeneratedColumn({ unsigned: true })
  id: number;

  @Column({ name: 'user_id', type: 'int', unsigned: true, unique: true })
  userId: number;

  @Column({
    name: 'business_name',
    type: 'varchar',
    length: 150,
    nullable: true,
  })
  businessName: string | null;

  @Column({
    name: 'business_type',
    type: 'varchar',
    length: 100,
    nullable: true,
  })
  businessType: string | null;

  @Column({ type: 'varchar', length: 100, nullable: true })
  district: string | null;

  @Column({
    name: 'verification_status',
    type: 'enum',
    enum: VerificationStatus,
    default: VerificationStatus.UNVERIFIED,
  })
  verificationStatus: VerificationStatus;

  @Column({
    name: 'show_phone_publicly',
    type: 'boolean',
    default: false,
  })
  showPhonePublicly: boolean;

  @OneToOne(() => User, (user) => user.buyerProfile, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: User;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
