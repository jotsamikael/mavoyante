// backend/src/wallet/entities/wallet.entity.ts
import { ApiProperty } from '@nestjs/swagger';
import { BaseEntity } from 'src/baseEntity/base.entity';
import { UserEntity } from 'src/user/user.entity';
import { WalletTransactionEntity } from 'src/wallet-transaction/entities/wallet-transaction.entity';
import { Column, Entity, OneToOne, JoinColumn, OneToMany } from 'typeorm';

@Entity('wallets')
export class WalletEntity extends BaseEntity {
  @Column()
  @ApiProperty({ description: 'User ID who owns this wallet' })
  userId: number;

  @OneToOne(() => UserEntity, { eager: true })
  @JoinColumn({ name: 'userId' })
  @ApiProperty({ type: () => UserEntity })
  user: UserEntity;

  @Column({ type: 'int', default: 0 })
  @ApiProperty({ description: 'Current coin balance (cached from transactions)' })
  coinsBalance: number;

  @Column({ type: 'decimal', precision: 10, scale: 2, default: 0.00 })
  @ApiProperty({ description: 'Total coins ever earned by user' })
  totalCoinsEarned: number;

  @Column({ type: 'decimal', precision: 10, scale: 2, default: 0.00 })
  @ApiProperty({ description: 'Total coins ever spent by user' })
  totalCoinsSpent: number;

  @Column({ type: 'decimal', precision: 10, scale: 2, default: 0.00 })
  @ApiProperty({ description: 'Total amount paid in real currency' })
  totalAmountPaid: number;

  @Column({ default: true })
  @ApiProperty({ description: 'Whether the wallet is active' })
  isActive: boolean;

  @Column({ type: 'text', nullable: true })
  @ApiProperty({ description: 'Admin notes about this wallet', required: false })
  adminNotes: string;

  // Relations
  @OneToMany(() => WalletTransactionEntity, transaction => transaction.wallet)
  transactions: WalletTransactionEntity[];
}