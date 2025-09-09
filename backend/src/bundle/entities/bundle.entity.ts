// backend/src/wallet/entities/bundle.entity.ts
import { ApiProperty } from '@nestjs/swagger';
import { BaseEntity } from 'src/baseEntity/base.entity';
import { Column, Entity, OneToMany } from 'typeorm';
import { OrderEntity } from 'src/order/entities/order.entity';

export enum BundleStatus {
  ACTIVE = 'active',
  INACTIVE = 'inactive',
  DISCONTINUED = 'discontinued',
}

@Entity('bundles')
export class BundleEntity extends BaseEntity {
  @Column({ unique: true })
  @ApiProperty({ description: 'Unique name for the bundle' })
  name: string;

  @Column({ type: 'text' })
  @ApiProperty({ description: 'Description of the bundle' })
  description: string;

  @Column({ type: 'int' })
  @ApiProperty({ description: 'Number of coins in this bundle' })
  coinsAmount: number;

  @Column({ type: 'decimal', precision: 10, scale: 2 })
  @ApiProperty({ description: 'Price in real currency' })
  price: number;

  @Column({ type: 'varchar', length: 3, default: 'EUR' })
  @ApiProperty({ description: 'Currency code' })
  currency: string;

  @Column({ type: 'int', default: 0 })
  @ApiProperty({ description: 'Bonus coins included' })
  bonusCoins: number;

  @Column({ type: 'decimal', precision: 5, scale: 2, nullable: true })
  @ApiProperty({ description: 'Discount percentage', required: false })
  discountPercentage: number;

  @Column({
    type: 'enum',
    enum: BundleStatus,
    default: BundleStatus.ACTIVE,
  })
  @ApiProperty({ enum: BundleStatus, description: 'Bundle status' })
  status: BundleStatus;

  @Column({ default: 0 })
  @ApiProperty({ description: 'Number of times this bundle was purchased' })
  purchaseCount: number;

  @Column({ type: 'int', nullable: true })
  @ApiProperty({ description: 'Maximum number of purchases allowed', required: false })
  maxPurchases: number;

  @Column({ type: 'datetime', nullable: true })
  @ApiProperty({ description: 'Bundle availability start date', required: false })
  availableFrom: Date;

  @Column({ type: 'datetime', nullable: true })
  @ApiProperty({ description: 'Bundle availability end date', required: false })
  availableUntil: Date;

  @Column({ type: 'json', nullable: true })
  @ApiProperty({ description: 'Additional bundle metadata', required: false })
  metadata: Record<string, any>;

  // Relations
  @OneToMany(() => OrderEntity, order => order.bundle)
  orders: OrderEntity[];
}