// backend/src/psychic-profile/entities/psychic-profile.entity.ts
import { ApiProperty } from '@nestjs/swagger';
import { BaseEntity } from 'src/baseEntity/base.entity';
import { SpecialtyEntity } from 'src/speciality/entities/speciality.entity';
import { UserEntity } from 'src/user/user.entity';
import { Column, Entity, OneToOne, JoinColumn, ManyToOne, OneToMany } from 'typeorm';
import { PsychicSpecialtyEntity } from './psychic-specialty.entity';
import { UploadedFileEntity } from 'src/uploaded-file/uploaded-file.entity';

export enum PsychicStatus {
  INACTIVE = 'inactive',
  ACTIVE = 'active',
  SUSPENDED = 'suspended'
}


@Entity('psychic_profiles')
export class PsychicProfileEntity extends BaseEntity {
  @Column()
  @ApiProperty({ description: 'User ID of the psychic' })
  userId: number;

  @OneToOne(() => UserEntity, { eager: true })
  @JoinColumn({ name: 'userId' })
  @ApiProperty({ type: () => UserEntity })
  user: UserEntity;

  @Column({
    type: 'enum',
    enum: PsychicStatus,
    default: PsychicStatus.INACTIVE
  })
  @ApiProperty({ enum: PsychicStatus, description: 'Current status of the psychic' })
  status: PsychicStatus;

  @Column()
  @ApiProperty({ description: 'Display name for the psychic' })
  displayName: string;

  @Column({ type: 'text', nullable: true })
  @ApiProperty({ description: 'Biography of the psychic', required: false })
  bio: string;

  @Column({ nullable: true })
  @ApiProperty({ description: 'Avatar URL', required: false })
  avatarUrl: string;

  @Column({ type: 'json', nullable: true })
  @ApiProperty({ description: 'Languages spoken', example: ['fr', 'en'], required: false })
  languages: string[];

  @Column()
  @ApiProperty({ description: 'Coins charged per message' })
  coinsPerMessage: number;

  @Column({ type: 'decimal', precision: 5, scale: 2, default: 70.00 })
  @ApiProperty({ description: 'Commission percentage for the psychic' })
  commissionPercentage: number;

  @Column({ default: 0 })
  @ApiProperty({ description: 'Total likes received' })
  likesCount: number;

  @Column({ type: 'decimal', precision: 3, scale: 2, nullable: true })
  @ApiProperty({ description: 'Trust score based on reviews', required: false })
  trustScore: number;

  @Column({ nullable: true, unique: true })
  @ApiProperty({ description: 'Current active consultation ID', required: false })
  currentConsultationId: number;

  // Admin-only fields for management
  @Column({ type: 'text', nullable: true })
  @ApiProperty({ description: 'Admin notes about this psychic', required: false })
  adminNotes: string;

  @Column({ nullable: true })
  @ApiProperty({ description: 'Date when psychic was last reviewed by admin', required: false })
  lastAdminReviewDate: Date;

  // Add this relation
  @OneToMany(() => PsychicSpecialtyEntity, psychicSpecialty => psychicSpecialty.psychicProfile)
  @ApiProperty({ type: () => [PsychicSpecialtyEntity] })
  psychicSpecialties: PsychicSpecialtyEntity[];

  // Helper method to get specialties
  get specialties(): SpecialtyEntity[] {
    return this.psychicSpecialties?.map(ps => ps.specialty) || [];
  }

  @Column({ nullable: true })
@ApiProperty({ description: 'Avatar URL from Cloudinary', required: false })
avatar: string;

@Column({ nullable: true })
@ApiProperty({ description: 'Reference to uploaded file entity', required: false })
avatarFileId: number;

// Add relation to uploaded file
@ManyToOne(() => UploadedFileEntity, { nullable: true })
@JoinColumn({ name: 'avatarFileId' })
avatarFile: UploadedFileEntity;
}