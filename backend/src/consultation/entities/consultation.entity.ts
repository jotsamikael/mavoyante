// backend/src/consultation/entities/consultation.entity.ts
import { ApiProperty } from '@nestjs/swagger';
import { BaseEntity } from 'src/baseEntity/base.entity';
import { UserEntity } from 'src/user/user.entity';
import { PsychicProfileEntity } from 'src/psychic-profile/entities/psychic-profile.entity';
import { Column, Entity, ManyToOne, JoinColumn, OneToMany } from 'typeorm';
import { MessageEntity } from 'src/message/entities/message.entity';

export enum ConsultationStatus {
  PENDING = 'pending',
  ACTIVE = 'active',
  COMPLETED = 'completed',
  CANCELLED = 'cancelled',
  EXPIRED = 'expired'
}

export enum ConsultationType {
  CHAT = 'chat',
  VOICE = 'voice',
  VIDEO = 'video'
}

@Entity('consultations')
export class ConsultationEntity extends BaseEntity {
  @Column()
  @ApiProperty({ description: 'User ID who requested the consultation' })
  userId: number;

  @Column()
  @ApiProperty({ description: 'Psychic ID who will provide the consultation' })
  psychicId: number;

  @Column({ type: 'enum', enum: ConsultationStatus, default: ConsultationStatus.PENDING })
  @ApiProperty({ description: 'Current status of the consultation' })
  status: ConsultationStatus;

  @Column({ type: 'enum', enum: ConsultationType, default: ConsultationType.CHAT })
  @ApiProperty({ description: 'Type of consultation' })
  type: ConsultationType;

  @Column({ type: 'text', nullable: true })
  @ApiProperty({ description: 'User\'s question or topic for consultation', required: false })
  question: string;

  @Column({ type: 'decimal', precision: 10, scale: 2, default: 0 })
  @ApiProperty({ description: 'Total coins spent on this consultation' })
  totalCoinsSpent: number;

  @Column({ type: 'decimal', precision: 10, scale: 2, default: 0 })
  @ApiProperty({ description: 'Coins per message rate' })
  coinsPerMessage: number;

  @Column({ type: 'timestamp', nullable: true })
  @ApiProperty({ description: 'When the consultation started', required: false })
  startedAt: Date;

  @Column({ type: 'timestamp', nullable: true })
  @ApiProperty({ description: 'When the consultation ended', required: false })
  endedAt: Date;

  @Column({ type: 'timestamp', nullable: true })
  @ApiProperty({ description: 'When the consultation expires', required: false })
  expiresAt: Date;

  @Column({ type: 'int', default: 0 })
  @ApiProperty({ description: 'Total number of messages exchanged' })
  messageCount: number;

  @Column({ type: 'json', nullable: true })
  @ApiProperty({ description: 'Additional consultation metadata', required: false })
  metadata: Record<string, any>;

  // Relations
  @ManyToOne(() => UserEntity, { eager: true })
  @JoinColumn({ name: 'userId' })
  user: UserEntity;

  @ManyToOne(() => PsychicProfileEntity, { eager: true })
  @JoinColumn({ name: 'psychicId' })
  psychic: PsychicProfileEntity;

  @OneToMany(() => MessageEntity, message => message.consultation)
  messages: MessageEntity[];
}