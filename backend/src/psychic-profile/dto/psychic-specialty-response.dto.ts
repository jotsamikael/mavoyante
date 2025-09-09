// backend/src/psychic-profile/dto/psychic-specialty-response.dto.ts
import { ApiProperty } from '@nestjs/swagger';
import { SpecialtyResponseDto } from 'src/speciality/dto/specialty-response.dto';

export class PsychicSpecialtyResponseDto {
  @ApiProperty({ example: 1 })
  id: number;

  @ApiProperty({ example: 1 })
  psychicProfileId: number;

  @ApiProperty({ example: 1 })
  specialtyId: number;

  @ApiProperty({ example: 8 })
  experienceLevel: number;

  @ApiProperty({ example: 'I have been practicing clairvoyance for over 10 years' })
  notes: string;

  @ApiProperty({ example: true })
  isActive: boolean;

  @ApiProperty({ type: SpecialtyResponseDto })
  specialty: SpecialtyResponseDto;

  @ApiProperty({ example: '2024-01-01T00:00:00.000Z' })
  createdAt: Date;

  @ApiProperty({ example: '2024-01-01T00:00:00.000Z' })
  updatedAt: Date;
}