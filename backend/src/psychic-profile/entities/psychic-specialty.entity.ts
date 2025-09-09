// backend/src/psychic-profile/entities/psychic-specialty.entity.ts
import { ApiProperty } from '@nestjs/swagger';
import { BaseEntity } from 'src/baseEntity/base.entity';
import { PsychicProfileEntity } from './psychic-profile.entity';
import { Column, Entity, ManyToOne, JoinColumn, Unique } from 'typeorm';
import { SpecialtyEntity } from 'src/speciality/entities/speciality.entity';

@Entity('psychic_specialties')
@Unique(['psychicProfileId', 'specialtyId'])
export class PsychicSpecialtyEntity extends BaseEntity {
  @Column()
  @ApiProperty({ description: 'Psychic profile ID' })
  psychicProfileId: number;

  @ManyToOne(() => PsychicProfileEntity, psychic => psychic.psychicSpecialties, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'psychicProfileId' })
  @ApiProperty({ type: () => PsychicProfileEntity })
  psychicProfile: PsychicProfileEntity;

  @Column()
  @ApiProperty({ description: 'Specialty ID' })
  specialtyId: number;

  @ManyToOne(() => SpecialtyEntity, { eager: true })
  @JoinColumn({ name: 'specialtyId' })
  @ApiProperty({ type: () => SpecialtyEntity })
  specialty: SpecialtyEntity;

  @Column({ type: 'int', default: 0 })
  @ApiProperty({ description: 'Experience level in this specialty (1-10)', example: 8 })
  experienceLevel: number;

  @Column({ type: 'text', nullable: true })
  @ApiProperty({ description: 'Additional notes about this specialty', required: false })
  notes: string;

  @Column({ default: true })
  @ApiProperty({ description: 'Whether this specialty is active for the psychic' })
  isActive: boolean;
}