// backend/src/wallet/entities/wallet-transaction.entity.ts
import { ApiProperty } from '@nestjs/swagger';
import { BaseEntity } from 'src/baseEntity/base.entity';
import { Column, Entity, ManyToOne, JoinColumn } from 'typeorm';
import { WalletEntity } from 'src/wallet/entities/wallet.entity';

export enum TransactionType {
  SIGNUP_BONUS = 'signup_bonus',
  BUNDLE_CREDIT = 'bundle_credit',
  MESSAGE_DEBIT = 'message_debit',
  MESSAGE_CREDIT = 'message_credit',
  REFUND = 'refund',
  ADMIN_ADJUST = 'admin_adjust',
  PAYOUT_LOCK = 'payout_lock',
  PAYOUT_SETTLE = 'payout_settle',
  CONSULTATION_CREDIT = 'consultation_credit',
  CONSULTATION_DEBIT = 'consultation_debit',
}

export enum ReferenceType {
  ORDER = 'order',
  MESSAGE = 'message',
  PAYOUT = 'payout',
  PROMO = 'promo',
  ADMIN = 'admin',
  CONSULTATION = 'consultation',
  BUNDLE = 'bundle',
}

@Entity('wallet_transactions')
export class WalletTransactionEntity extends BaseEntity {
  @Column()
  @ApiProperty({ description: 'Wallet ID this transaction belongs to' })
  walletId: number;

  @ManyToOne(() => WalletEntity, wallet => wallet.transactions)
  @JoinColumn({ name: 'walletId' })
  @ApiProperty({ type: () => WalletEntity })
  wallet: WalletEntity;

  @Column({
    type: 'enum',
    enum: TransactionType,
  })
  @ApiProperty({ enum: TransactionType, description: 'Type of transaction' })
  type: TransactionType;

  @Column({ type: 'int' })
  @ApiProperty({ description: 'Coins delta (positive for credit, negative for debit)' })
  coinsDelta: number;

  @Column({ type: 'decimal', precision: 10, scale: 2, nullable: true })
  @ApiProperty({ description: 'Amount in real currency (for purchases)', required: false })
  amountPaid: number;

  @Column({
    type: 'enum',
    enum: ReferenceType,
    nullable: true,
  })
  @ApiProperty({ enum: ReferenceType, description: 'Type of reference object', required: false })
  referenceType: ReferenceType;

  @Column({ nullable: true })
  @ApiProperty({ description: 'ID of the reference object', required: false })
  referenceId: number;

  @Column({ type: 'text', nullable: true })
  @ApiProperty({ description: 'Transaction note or description', required: false })
  note: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  @ApiProperty({ description: 'External transaction ID (Stripe, etc.)', required: false })
  externalTransactionId: string;

  @Column({ type: 'json', nullable: true })
  @ApiProperty({ description: 'Additional metadata for the transaction', required: false })
  metadata: Record<string, any>;

  @Column({ type: 'decimal', precision: 10, scale: 2 })
  @ApiProperty({ description: 'Balance after this transaction' })
  balanceAfter: number;

  @Column({ default: false })
  @ApiProperty({ description: 'Whether this transaction is locked (for payouts)' })
  isLocked: boolean;

  @Column({ nullable: true })
  @ApiProperty({ description: 'Date when transaction was locked', required: false })
  lockedAt: Date;

  @Column({ nullable: true })
  @ApiProperty({ description: 'Date when transaction was settled', required: false })
  settledAt: Date;
}