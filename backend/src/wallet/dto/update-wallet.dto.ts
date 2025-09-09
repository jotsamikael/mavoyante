// backend/src/wallet/dto/update-wallet.dto.ts
import { PartialType } from '@nestjs/swagger';
import { CreateWalletDto } from './create-wallet.dto';
import { ApiProperty } from '@nestjs/swagger';
import { IsOptional, IsString, IsBoolean } from 'class-validator';

export class UpdateWalletDto extends PartialType(CreateWalletDto) {
  @ApiProperty({ example: true, description: 'Wallet active status', required: false })
  @IsOptional()
  @IsBoolean({ message: 'IsActive must be a boolean' })
  isActive?: boolean;

  @ApiProperty({ example: 'Updated admin notes', description: 'Admin notes', required: false })
  @IsOptional()
  @IsString({ message: 'Admin notes must be a string' })
  adminNotes?: string;
}