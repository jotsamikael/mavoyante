// backend/src/wallet/dto/create-wallet.dto.ts
import { ApiProperty } from '@nestjs/swagger';
import { IsNumber, IsOptional, IsString, Min } from 'class-validator';

export class CreateWalletDto {
  @ApiProperty({ example: 123, description: 'User ID for the wallet' })
  @IsNumber({}, { message: 'User ID must be a number' })
  @Min(1, { message: 'User ID must be positive' })
  userId: number;

  @ApiProperty({ example: 0, description: 'Initial coin balance', required: false })
  @IsOptional()
  @IsNumber({}, { message: 'Initial balance must be a number' })
  @Min(0, { message: 'Initial balance cannot be negative' })
  initialBalance?: number;

  @ApiProperty({ example: 'Welcome bonus wallet', description: 'Admin notes', required: false })
  @IsOptional()
  @IsString({ message: 'Admin notes must be a string' })
  adminNotes?: string;
}