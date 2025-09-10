// backend/src/psychic-profile/dto/create-psychic-profile.dto.ts
import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsNotEmpty, IsString, IsNumber, IsOptional, IsArray, Min, Max, IsEnum, MinLength } from 'class-validator';
import { Transform, Type } from 'class-transformer';
import { PsychicStatus } from '../entities/psychic-profile.entity';

export class CreatePsychicProfileDto {
  @ApiProperty({ example: 'John', description: 'First name of the psychic' })
  @IsNotEmpty({ message: 'First name is required' })
  @IsString({ message: 'First name must be a string' })
  firstName: string;

  @ApiProperty({ example: 'Doe', description: 'Last name of the psychic' })
  @IsNotEmpty({ message: 'Last name is required' })
  @IsString({ message: 'Last name must be a string' })
  lastName: string;

  @ApiProperty({ example: 'john.doe@example.com', description: 'Email address' })
  @IsEmail({}, { message: 'Please provide a valid email address' })
  email: string;

  @ApiProperty({ example: '+1234567890', description: 'Phone number' })
  @IsNotEmpty({ message: 'Phone number is required' })
  @IsString({ message: 'Phone number must be a string' })
  phone: string;

  @ApiProperty({ example: 'Psychic John', description: 'Display name for the psychic' })
  @IsNotEmpty({ message: 'Display name is required' })
  @IsString({ message: 'Display name must be a string' })
  displayName: string;

  @ApiProperty({ 
    example: 'Experienced psychic with 10 years of practice in tarot reading and spiritual guidance',
    description: 'Biography of the psychic',
    required: false 
  })
  @IsOptional()
  @IsString({ message: 'Bio must be a string' })
  bio?: string;

  @ApiProperty({ example: 50, description: 'Coins charged per message', minimum: 1 })
  @Transform(({ value }) => parseInt(value))
  @IsNumber({}, { message: 'Coins per message must be a number' })
  @Min(1, { message: 'Coins per message must be at least 1' })
  coinsPerMessage: number;

  @ApiProperty({ example: 70.00, description: 'Commission percentage', minimum: 0, maximum: 100 })
  @IsOptional()
  @Transform(({ value }) => value ? parseFloat(value) : undefined)
  @IsNumber({}, { message: 'Commission percentage must be a number' })
  @Min(0, { message: 'Commission percentage cannot be negative' })
  @Max(100, { message: 'Commission percentage cannot exceed 100' })
  commissionPercentage?: number;

  @ApiProperty({ example: ['fr', 'en'], description: 'Languages spoken by the psychic', required: false })
  @IsOptional()
  @Transform(({ value }) => typeof value === 'string' ? value.split(',') : value)
  @IsArray({ message: 'Languages must be an array' })
  languages?: string[];

  @ApiProperty({ 
    enum: PsychicStatus, 
    example: PsychicStatus.ACTIVE, 
    description: 'Initial status of the psychic',
    required: false 
  })
  @IsOptional()
  @IsEnum(PsychicStatus, { message: 'Status must be a valid psychic status' })
  status?: PsychicStatus;

  @ApiProperty({ 
    example: 'Initial psychic account created by admin',
    description: 'Admin notes about this psychic',
    required: false 
  })
  @IsOptional()
  @IsString({ message: 'Admin notes must be a string' })
  adminNotes?: string;

  @ApiProperty({ 
    type: 'string', 
    format: 'binary',
    description: 'Avatar image file for the psychic',
    required: false 
  })
  @IsOptional()
  avatar?: Express.Multer.File;

  // Add password field to the DTO
  @ApiProperty({ 
    example: 'DefaultPassword123!', 
    description: 'Password for the psychic account',
    required: false 
  })
  @IsOptional()
  @IsString({ message: 'Password must be a string' })
  @MinLength(8, { message: 'Password must be at least 8 characters' })
  password?: string;
}