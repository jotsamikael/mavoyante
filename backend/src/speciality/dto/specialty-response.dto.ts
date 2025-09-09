import { ApiProperty } from '@nestjs/swagger';

export class SpecialtyResponseDto {
  @ApiProperty({ example: 1 })
  id: number;

  @ApiProperty({ example: 'clairvoyance' })
  slug: string;

  @ApiProperty({ example: 'Clairvoyance' })
  name: string;

  @ApiProperty({ example: 'The ability to perceive information about events, people, or objects through extrasensory perception' })
  description: string;

  @ApiProperty({ example: '��' })
  icon: string;

  @ApiProperty({ example: true })
  isActive: boolean;

  @ApiProperty({ example: 15 })
  psychicCount: number;

  @ApiProperty({ example: { category: 'divination', difficulty: 'intermediate' } })
  metadata: Record<string, any>;

  @ApiProperty({ example: '2024-01-01T00:00:00.000Z' })
  createdAt: Date;

  @ApiProperty({ example: '2024-01-01T00:00:00.000Z' })
  updatedAt: Date;
}