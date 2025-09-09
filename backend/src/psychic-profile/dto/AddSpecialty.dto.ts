import { ApiProperty } from '@nestjs/swagger';
import { IsNumber, IsOptional, IsString, Min, Max, IsNotEmpty } from 'class-validator';

export class AddSpecialtyDto {
  @ApiProperty({ 
    description: 'Specialty ID to add to psychic profile',
    example: 1
  })
  @IsNotEmpty({ message: 'Specialty ID is required' })
  @IsNumber({}, { message: 'Specialty ID must be a number' })
  specialtyId: number;

  @ApiProperty({ 
    description: 'Experience level in this specialty (1-10)',
    example: 7,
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
    description: 'Additional notes about this specialty',
    example: 'Certified in advanced tarot reading techniques',
    required: false
  })
  @IsOptional()
  @IsString({ message: 'Notes must be a string' })
  notes?: string;
}