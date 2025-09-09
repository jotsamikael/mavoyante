// backend/src/wallet/dto/transaction-response.dto.ts
import { ApiProperty } from '@nestjs/swagger';
import { TransactionType, ReferenceType } from 'src/wallet-transaction/entities/wallet-transaction.entity';

export class TransactionResponseDto {
  @ApiProperty({ example: 1 })
  id: number;

  @ApiProperty({ example: 123 })
  walletId: number;

  @ApiProperty({ enum: TransactionType })
  type: TransactionType;

  @ApiProperty({ example: 100 })
  coinsDelta: number;

  @ApiProperty({ example: 5.00 })
  amountPaid: number;

  @ApiProperty({ enum: ReferenceType })
  referenceType: ReferenceType;

  @ApiProperty({ example: 456 })
  referenceId: number;

  @ApiProperty({ example: 'Welcome bonus for new user' })
  note: string;

  @ApiProperty({ example: 'stripe_pi_1234567890' })
  externalTransactionId: string;

  @ApiProperty({ example: { bundleName: 'Starter Pack' } })
  metadata: Record<string, any>;

  @ApiProperty({ example: 100 })
  balanceAfter: number;

  @ApiProperty({ example: false })
  isLocked: boolean;

  @ApiProperty({ example: '2024-01-01T00:00:00.000Z' })
  lockedAt: Date;

  @ApiProperty({ example: '2024-01-01T00:00:00.000Z' })
  settledAt: Date;

  @ApiProperty({ example: '2024-01-01T00:00:00.000Z' })
  createdAt: Date;
}