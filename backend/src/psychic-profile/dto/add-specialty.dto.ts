import { ApiProperty } from '@nestjs/swagger';
import { IsNumber, IsNotEmpty, IsOptional, IsString, IsBoolean, Min, Max } from 'class-validator';

export class AddSpecialtyDto {
  @ApiProperty({ example: 1, description: 'Specialty ID to add' })
  @IsNotEmpty({ message: 'Specialty ID is required' })
  @IsNumber({}, { message: 'Specialty ID must be a number' })
  specialtyId: number;

  @ApiProperty({ 
    example: 8, 
    description: 'Experience level in this specialty (1-10)',
    minimum: 1,
    maximum: 10,
    required: false 
  })
  @IsOptional()
  @IsNumber({}, { message: 'Experience level must be a number' })
  @Min(1, { message: 'Experience level must be at least 1' })
  @Max(10, { message: 'Experience level cannot exceed 10' })
  experienceLevel?: number;

  @ApiProperty({ 
    example: 'I have been practicing clairvoyance for over 10 years',
    description: 'Additional notes about this specialty',
    required: false 
  })
  @IsOptional()
  @IsString({ message: 'Notes must be a string' })
  notes?: string;
}