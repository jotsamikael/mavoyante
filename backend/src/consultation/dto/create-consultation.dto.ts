import { ApiProperty } from '@nestjs/swagger';
import { IsEnum, IsOptional, IsString, IsNumber, Min } from 'class-validator';
import { ConsultationType } from '../entities/consultation.entity';

export class CreateConsultationDto {
  @ApiProperty({ description: 'Psychic ID to consult with' })
  @IsNumber()
  psychicId: number;

  @ApiProperty({ description: 'Type of consultation', enum: ConsultationType })
  @IsEnum(ConsultationType)
  type: ConsultationType;

  @ApiProperty({ description: 'User\'s question or topic', required: false })
  @IsOptional()
  @IsString()
  question?: string;

  @ApiProperty({ description: 'Coins per message rate', required: false })
  @IsOptional()
  @IsNumber()
  @Min(0)
  coinsPerMessage?: number;
}