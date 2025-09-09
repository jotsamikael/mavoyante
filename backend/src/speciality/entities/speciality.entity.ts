// backend/src/specialty/entities/specialty.entity.ts
import { ApiProperty } from '@nestjs/swagger';
import { BaseEntity } from 'src/baseEntity/base.entity';
import { Column, Entity, ManyToMany } from 'typeorm';
import { PsychicProfileEntity } from 'src/psychic-profile/entities/psychic-profile.entity';

@Entity('specialties')
export class SpecialtyEntity extends BaseEntity {
  @Column({ unique: true })
  @ApiProperty({ description: 'Unique slug for the specialty', example: 'clairvoyance' })
  slug: string;

  @Column()
  @ApiProperty({ description: 'Display name of the specialty', example: 'Clairvoyance' })
  name: string;

  @Column({ type: 'text', nullable: true })
  @ApiProperty({ description: 'Description of the specialty', required: false })
  description: string;

  @Column({ nullable: true })
  @ApiProperty({ description: 'Icon or emoji for the specialty', example: '🔮', required: false })
  icon: string;

  @Column({ default: true })
  @ApiProperty({ description: 'Whether the specialty is active', example: true })
  isActive: boolean;

  @Column({ type: 'int', default: 0 })
  @ApiProperty({ description: 'Number of psychics with this specialty' })
  psychicCount: number;

  @Column({ type: 'json', nullable: true })
  @ApiProperty({ description: 'Additional metadata for the specialty', required: false })
  metadata: Record<string, any>;

  // Relations
  @ManyToMany(() => PsychicProfileEntity, psychic => psychic.specialties)
  psychics: PsychicProfileEntity[];
}