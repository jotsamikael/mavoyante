// backend/src/wallet/dto/wallet-response.dto.ts
import { ApiProperty } from '@nestjs/swagger';
import { UserEntity } from 'src/user/user.entity';

export class WalletResponseDto {
  @ApiProperty({ example: 1 })
  id: number;

  @ApiProperty({ example: 123 })
  userId: number;

  @ApiProperty({ example: 1500 })
  coinsBalance: number;

  @ApiProperty({ example: 2000.00 })
  totalCoinsEarned: number;

  @ApiProperty({ example: 500.00 })
  totalCoinsSpent: number;

  @ApiProperty({ example: 25.00 })
  totalAmountPaid: number;

  @ApiProperty({ example: true })
  isActive: boolean;

  @ApiProperty({ example: 'Active wallet for user' })
  adminNotes: string;

  @ApiProperty({ type: () => UserEntity })
  user: {
    id: number;
    firstName: string;
    lastName: string;
    email: string;
  };

  @ApiProperty({ example: '2024-01-01T00:00:00.000Z' })
  createdAt: Date;

  @ApiProperty({ example: '2024-01-01T00:00:00.000Z' })
  updatedAt: Date;
}