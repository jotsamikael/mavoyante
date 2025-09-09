// backend/src/consultation/entities/consultation-message.entity.ts
import { ApiProperty } from '@nestjs/swagger';
import { BaseEntity } from 'src/baseEntity/base.entity';
import { UserEntity } from 'src/user/user.entity';
import { PsychicProfileEntity } from 'src/psychic-profile/entities/psychic-profile.entity';
import { Column, Entity, ManyToOne, JoinColumn } from 'typeorm';
import { ConsultationEntity } from 'src/consultation/entities/consultation.entity';

export enum MessageType {
  TEXT = 'text',
  IMAGE = 'image',
  AUDIO = 'audio',
  FILE = 'file'
}

export enum MessageSender {
  USER = 'user',
  PSYCHIC = 'psychic'
}

@Entity('messages')
export class MessageEntity extends BaseEntity {
  @Column()
  @ApiProperty({ description: 'Consultation ID this message belongs to' })
  consultationId: number;

  @Column({ type: 'enum', enum: MessageSender })
  @ApiProperty({ description: 'Who sent this message' })
  sender: MessageSender;

  @Column({ nullable: true })
  @ApiProperty({ description: 'User ID if sender is user', required: false })
  userId?: number ;

  @Column({ nullable: true })
  @ApiProperty({ description: 'Psychic ID if sender is psychic', required: false })
  psychicId?: number ;

  @Column({ type: 'enum', enum: MessageType, default: MessageType.TEXT })
  @ApiProperty({ description: 'Type of message content' })
  type: MessageType;

  @Column({ type: 'text' })
  @ApiProperty({ description: 'Message content' })
  content: string;

  @Column({ type: 'decimal', precision: 10, scale: 2, default: 0 })
  @ApiProperty({ description: 'Coins charged for this message' })
  coinsCharged: number;

  @Column({ default: false })
  @ApiProperty({ description: 'Whether this message has been paid for' })
  isPaid: boolean;

  @Column({ type: 'timestamp', nullable: true })
  @ApiProperty({ description: 'When the message was read', required: false })
  readAt: Date;

  @Column({ type: 'json', nullable: true })
  @ApiProperty({ description: 'Additional message metadata', required: false })
  metadata: Record<string, any>;

  // Relations
  @ManyToOne(() => ConsultationEntity, consultation => consultation.messages)
  @JoinColumn({ name: 'consultationId' })
  consultation: ConsultationEntity;

  @ManyToOne(() => UserEntity, { nullable: true })
  @JoinColumn({ name: 'userId' })
  user: UserEntity;

  @ManyToOne(() => PsychicProfileEntity, { nullable: true })
  @JoinColumn({ name: 'psychicId' })
  psychic: PsychicProfileEntity;
}