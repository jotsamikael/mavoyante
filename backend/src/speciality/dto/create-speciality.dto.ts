import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsNotEmpty, IsOptional, IsBoolean, IsObject } from 'class-validator';

export class CreateSpecialtyDto {
  @ApiProperty({ example: 'clairvoyance', description: 'Unique slug for the specialty' })
  @IsNotEmpty({ message: 'Slug is required' })
  @IsString({ message: 'Slug must be a string' })
  slug: string;

  @ApiProperty({ example: 'Clairvoyance', description: 'Display name of the specialty' })
  @IsNotEmpty({ message: 'Name is required' })
  @IsString({ message: 'Name must be a string' })
  name: string;

  @ApiProperty({ 
    example: 'The ability to perceive information about events, people, or objects through extrasensory perception',
    description: 'Description of the specialty',
    required: false 
  })
  @IsOptional()
  @IsString({ message: 'Description must be a string' })
  description?: string;

  @ApiProperty({ example: '🔮', description: 'Icon or emoji for the specialty', required: false })
  @IsOptional()
  @IsString({ message: 'Icon must be a string' })
  icon?: string;

  @ApiProperty({ example: true, description: 'Whether the specialty is active', required: false })
  @IsOptional()
  @IsBoolean({ message: 'IsActive must be a boolean' })
  isActive?: boolean;

  @ApiProperty({ 
    example: { category: 'divination', difficulty: 'intermediate' },
    description: 'Additional metadata',
    required: false 
  })
  @IsOptional()
  @IsObject({ message: 'Metadata must be an object' })
  metadata?: Record<string, any>;
}