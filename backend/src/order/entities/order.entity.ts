// backend/src/wallet/entities/order.entity.ts
import { ApiProperty } from '@nestjs/swagger';
import { BaseEntity } from 'src/baseEntity/base.entity';
import { UserEntity } from 'src/user/user.entity';
import { Column, Entity, ManyToOne, JoinColumn } from 'typeorm';
import { BundleEntity } from 'src/bundle/entities/bundle.entity';

export enum OrderStatus {
  PENDING = 'pending',
  PROCESSING = 'processing',
  COMPLETED = 'completed',
  FAILED = 'failed',
  CANCELLED = 'cancelled',
  REFUNDED = 'refunded',
}

export enum PaymentMethod {
  STRIPE = 'stripe',
  PAYPAL = 'paypal',
  BANK_TRANSFER = 'bank_transfer',
}

@Entity('orders')
export class OrderEntity extends BaseEntity {
  @Column({ unique: true })
  @ApiProperty({ description: 'Unique order number' })
  orderNumber: string;

  @Column()
  @ApiProperty({ description: 'User ID who placed the order' })
  userId: number;

  @ManyToOne(() => UserEntity)
  @JoinColumn({ name: 'userId' })
  @ApiProperty({ type: () => UserEntity })
  user: UserEntity;

  @Column()
  @ApiProperty({ description: 'Bundle ID being purchased' })
  bundleId: number;

  @ManyToOne(() => BundleEntity)
  @JoinColumn({ name: 'bundleId' })
  @ApiProperty({ type: () => BundleEntity })
  bundle: BundleEntity;

  @Column({ type: 'int' })
  @ApiProperty({ description: 'Number of coins in this order' })
  coinsAmount: number;

  @Column({ type: 'decimal', precision: 10, scale: 2 })
  @ApiProperty({ description: 'Price paid for the order' })
  amount: number;

  @Column({ type: 'varchar', length: 3, default: 'EUR' })
  @ApiProperty({ description: 'Currency of the payment' })
  currency: string;

  @Column({
    type: 'enum',
    enum: OrderStatus,
    default: OrderStatus.PENDING,
  })
  @ApiProperty({ enum: OrderStatus, description: 'Current order status' })
  status: OrderStatus;

  @Column({
    type: 'enum',
    enum: PaymentMethod,
  })
  @ApiProperty({ enum: PaymentMethod, description: 'Payment method used' })
  paymentMethod: PaymentMethod;

  @Column({ type: 'varchar', length: 255, nullable: true })
  @ApiProperty({ description: 'External payment ID (Stripe, etc.)', required: false })
  externalPaymentId: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  @ApiProperty({ description: 'Payment intent ID', required: false })
  paymentIntentId: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  @ApiProperty({ description: 'Client secret for payment confirmation', required: false })
  clientSecret: string;

  @Column({ type: 'datetime', nullable: true })
  @ApiProperty({ description: 'Date when payment was completed', required: false })
  paidAt: Date;

  @Column({ type: 'datetime', nullable: true })
  @ApiProperty({ description: 'Date when coins were credited', required: false })
  creditedAt: Date;

  @Column({ type: 'text', nullable: true })
  @ApiProperty({ description: 'Failure reason if order failed', required: false })
  failureReason: string;

  @Column({ type: 'json', nullable: true })
  @ApiProperty({ description: 'Additional order metadata', required: false })
  metadata: Record<string, any>;
}