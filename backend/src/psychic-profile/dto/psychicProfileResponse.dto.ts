// backend/src/psychic-profile/dto/psychic-profile-response.dto.ts
import { ApiProperty } from '@nestjs/swagger';
import { PsychicStatus } from '../entities/psychic-profile.entity';
import { PsychicSpecialtyResponseDto } from './psychic-specialty-response.dto';

export class PsychicProfileResponseDto {
  @ApiProperty({ example: 1 })
  id: number;

  @ApiProperty({ example: 123 })
  userId: number;

  @ApiProperty({ example: 456 })
  createdBy: number;

  @ApiProperty({ enum: PsychicStatus })
  status: PsychicStatus;

  @ApiProperty({ example: 'Psychic John' })
  displayName: string;

  @ApiProperty({ example: 'Experienced psychic with 10 years of practice' })
  bio: string;

  @ApiProperty({ example: 'https://example.com/avatar.jpg' })
  avatarUrl: string;

  @ApiProperty({ example: ['fr', 'en'] })
  languages: string[];

  @ApiProperty({ example: 50 })
  coinsPerMessage: number;

  @ApiProperty({ example: 70.00 })
  commissionPercentage: number;

  @ApiProperty({ example: 150 })
  likesCount: number;

  @ApiProperty({ example: 4.5 })
  trustScore: number;

  @ApiProperty({ example: 789 })
  currentConsultationId: number;

  @ApiProperty({ example: 'Admin notes about this psychic' })
  adminNotes: string;

  @ApiProperty({ example: '2024-01-15T10:30:00.000Z' })
  lastAdminReviewDate: Date;

  @ApiProperty({
    description: 'User information',
    example: {
      id: 123,
      firstName: 'John',
      lastName: 'Doe',
      email: 'john.doe@example.com',
      phone: '+1234567890',
      profilePictureUrl: 'https://example.com/profile.jpg'
    }
  })
  user: {
    id: number;
    firstName: string;
    lastName: string;
    email: string;
    phone: string;
    profilePictureUrl: string;
  };

  @ApiProperty({
    description: 'Admin who created this psychic',
    example: {
      id: 456,
      firstName: 'Admin',
      lastName: 'User',
      email: 'admin@example.com'
    }
  })
  createdByAdmin: {
    id: number;
  };

  @ApiProperty({
    description: 'Psychic specialties with detailed information',
    type: [PsychicSpecialtyResponseDto],
    example: [
      {
        id: 1,
        psychicProfileId: 1,
        specialtyId: 1,
        experienceLevel: 8,
        notes: 'I have been practicing clairvoyance for over 10 years',
        isActive: true,
        specialty: {
          id: 1,
          slug: 'clairvoyance',
          name: 'Clairvoyance',
          description: 'The ability to perceive information about events, people, or objects through extrasensory perception',
          icon: '🔮',
          isActive: true,
          psychicCount: 15,
          metadata: { category: 'divination', difficulty: 'intermediate' },
          createdAt: '2024-01-01T00:00:00.000Z',
          updatedAt: '2024-01-01T00:00:00.000Z'
        },
        createdAt: '2024-01-01T00:00:00.000Z',
        updatedAt: '2024-01-01T00:00:00.000Z'
      }
    ]
  })
  psychicSpecialties: PsychicSpecialtyResponseDto[];

  @ApiProperty({ example: '2024-01-01T00:00:00.000Z' })
  createdAt: Date;

  @ApiProperty({ example: '2024-01-01T00:00:00.000Z' })
  updatedAt: Date;
}