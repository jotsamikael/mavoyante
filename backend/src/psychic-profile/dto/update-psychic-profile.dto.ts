import { PartialType } from '@nestjs/swagger';
import { CreatePsychicProfileDto } from './create-psychic-profile.dto';
import { ApiProperty } from '@nestjs/swagger';
import { IsOptional, IsEnum, IsString, IsNumber, Min, Max } from 'class-validator';
import { PsychicStatus } from '../entities/psychic-profile.entity';

export class UpdatePsychicProfileDto extends PartialType(CreatePsychicProfileDto) {
  @ApiProperty({ 
    enum: PsychicStatus, 
    description: 'Update psychic status',
    required: false 
  })
  @IsOptional()
  @IsEnum(PsychicStatus, { message: 'Status must be a valid psychic status' })
  status?: PsychicStatus;

  @ApiProperty({ 
    example: 'Updated admin notes',
    description: 'Admin notes about this psychic',
    required: false 
  })
  @IsOptional()
  @IsString({ message: 'Admin notes must be a string' })
  adminNotes?: string;

  @ApiProperty({ 
    example: 4.5,
    description: 'Update trust score',
    required: false 
  })
  @IsOptional()
  @IsNumber({}, { message: 'Trust score must be a number' })
  @Min(0, { message: 'Trust score cannot be negative' })
  @Max(5, { message: 'Trust score cannot exceed 5' })
  trustScore?: number;
}