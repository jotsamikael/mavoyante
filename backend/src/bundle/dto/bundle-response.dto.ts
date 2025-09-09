import { ApiProperty } from '@nestjs/swagger';
import { BundleStatus } from '../entities/bundle.entity';

export class BundleResponseDto {
  @ApiProperty({ example: 1 })
  id: number;

  @ApiProperty({ example: 'Starter Pack' })
  name: string;

  @ApiProperty({ example: 'Perfect for trying out our services' })
  description: string;

  @ApiProperty({ example: 100 })
  coinsAmount: number;

  @ApiProperty({ example: 5.00 })
  price: number;

  @ApiProperty({ example: 'EUR' })
  currency: string;

  @ApiProperty({ example: 10 })
  bonusCoins: number;

  @ApiProperty({ example: 10.00 })
  discountPercentage: number;

  @ApiProperty({ enum: BundleStatus })
  status: BundleStatus;

  @ApiProperty({ example: 150 })
  purchaseCount: number;

  @ApiProperty({ example: 1000 })
  maxPurchases: number;

  @ApiProperty({ example: '2024-01-01T00:00:00.000Z' })
  availableFrom: Date;

  @ApiProperty({ example: '2024-12-31T23:59:59.000Z' })
  availableUntil: Date;

  @ApiProperty({ example: { popular: true, featured: false } })
  metadata: Record<string, any>;

  @ApiProperty({ example: '2024-01-01T00:00:00.000Z' })
  createdAt: Date;

  @ApiProperty({ example: '2024-01-01T00:00:00.000Z' })
  updatedAt: Date;
}