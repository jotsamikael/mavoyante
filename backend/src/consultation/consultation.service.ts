// backend/src/consultation/consultation.service.ts
import { Injectable, NotFoundException, BadRequestException, ForbiddenException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, MoreThan, LessThan } from 'typeorm';
import { ConsultationEntity, ConsultationStatus } from './entities/consultation.entity';
import { CreateConsultationDto } from './dto/create-consultation.dto';
import { WalletService } from 'src/wallet/wallet.service';
import { PsychicProfileService } from 'src/psychic-profile/psychic-profile.service';
import { SendMessageDto } from 'src/message/dto/send-message.dto';
import { MessageEntity, MessageSender, MessageType } from 'src/message/entities/message.entity';
import { MessageService } from 'src/message/message.service';

@Injectable()
export class ConsultationService {
  constructor(
    @InjectRepository(ConsultationEntity)
    private consultationRepository: Repository<ConsultationEntity>,
    private messageService: MessageService,
    private walletService: WalletService,
    private psychicProfileService: PsychicProfileService,
  ) {}

  async createConsultation(userId: number, createDto: CreateConsultationDto): Promise<ConsultationEntity> {
    // Verify psychic exists and is active
    const psychic = await this.psychicProfileService.findById(createDto.psychicId);
    if (!psychic || psychic.status !== 'active') {
      throw new NotFoundException('Psychic not found or not active');
    }

    // Check if user has any pending consultations with this psychic
    const existingConsultation = await this.consultationRepository.findOne({
      where: {
        userId,
        psychicId: createDto.psychicId,
        status: ConsultationStatus.PENDING
      }
    });

    if (existingConsultation) {
      throw new BadRequestException('You already have a pending consultation with this psychic');
    }

    // Create consultation
    const consultation = this.consultationRepository.create({
      userId,
      psychicId: createDto.psychicId,
      type: createDto.type,
      question: createDto.question,
      coinsPerMessage: createDto.coinsPerMessage || psychic.coinsPerMessage,
      expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000), // 24 hours
      status: ConsultationStatus.PENDING
    });

    return await this.consultationRepository.save(consultation);
  }

  async startConsultation(consultationId: number, userId: number): Promise<ConsultationEntity> {
    const consultation = await this.consultationRepository.findOne({
      where: { id: consultationId, userId },
      relations: ['user', 'psychic']
    });

    if (!consultation) {
      throw new NotFoundException('Consultation not found');
    }

    if (consultation.status !== ConsultationStatus.PENDING) {
      throw new BadRequestException('Consultation cannot be started');
    }

    if (consultation.expiresAt < new Date()) {
      consultation.status = ConsultationStatus.EXPIRED;
      await this.consultationRepository.save(consultation);
      throw new BadRequestException('Consultation has expired');
    }

    consultation.status = ConsultationStatus.ACTIVE;
    consultation.startedAt = new Date();
    
    return await this.consultationRepository.save(consultation);
  }

  async sendMessage(
    consultationId: number, 
    senderId: number, 
    senderType: MessageSender,
    sendDto: SendMessageDto
  ): Promise<MessageEntity> {
    const consultation = await this.consultationRepository.findOne({
      where: { id: consultationId },
      relations: ['user', 'psychic']
    });

    if (!consultation) {
      throw new NotFoundException('Consultation not found');
    }

    if (consultation.status !== ConsultationStatus.ACTIVE) {
      throw new BadRequestException('Consultation is not active');
    }

    // Verify sender has permission
    if (senderType === MessageSender.USER && consultation.userId !== senderId) {
      throw new ForbiddenException('You cannot send messages to this consultation');
    }

    if (senderType === MessageSender.PSYCHIC && consultation.psychicId !== senderId) {
      throw new ForbiddenException('You cannot send messages to this consultation');
    }

    // Create message
   // Replace lines 112-121 with:
const messageData = {
  consultationId,
  sender: senderType,
  userId: senderType === MessageSender.USER ? senderId : undefined,
  psychicId: senderType === MessageSender.PSYCHIC ? senderId : undefined,
  type: sendDto.type || MessageType.TEXT,
  content: sendDto.content,
  coinsCharged: sendDto.coinsCharged || 0,
  isPaid: sendDto.coinsCharged === 0
};

const message = await this.messageService.create(messageData as MessageEntity);
    
    // If message costs coins and sender is user, charge the wallet
    if (message.coinsCharged > 0 && senderType === MessageSender.USER) {
      const hasEnoughCoins = await this.walletService.hasEnoughCoins(
        consultation.userId, 
        message.coinsCharged
      );
    
      if (!hasEnoughCoins) {
        throw new BadRequestException('Insufficient coins to send this message');
      }

    
      // Deduct coins from user's wallet
      await this.walletService.deductCoins(
        consultation.userId,
        message.coinsCharged,
        'consultation_message',
        `Message in consultation #${consultationId}`
      );
    
      message.isPaid = true;
      await this.messageService.save(message);
    }
    //TODO: Send to firebase realtime database
    
    // Update consultation stats
    consultation.messageCount += 1;
    consultation.totalCoinsSpent += message.coinsCharged;
    await this.consultationRepository.save(consultation);
    
    return message;

 
  }

  async getConsultationMessages(consultationId: number, userId: number): Promise<MessageEntity[]> {
    const consultation = await this.consultationRepository.findOne({
      where: { id: consultationId, userId }
    });

    if (!consultation) {
      throw new NotFoundException('Consultation not found');
    }

    return await this.messageService.find({
      where: { consultationId },
      order: { createdAt: 'ASC' },
      relations: ['user', 'psychic']
    });
  }

  async getUserConsultations(userId: number): Promise<ConsultationEntity[]> {
    return await this.consultationRepository.find({
      where: { userId },
      relations: ['psychic', 'user'],
      order: { createdAt: 'DESC' }
    });
  }

  async getPsychicConsultations(psychicId: number): Promise<ConsultationEntity[]> {
    return await this.consultationRepository.find({
      where: { psychicId },
      relations: ['user', 'psychic'],
      order: { createdAt: 'DESC' }
    });
  }

  async completeConsultation(consultationId: number, userId: number): Promise<ConsultationEntity> {
    const consultation = await this.consultationRepository.findOne({
      where: { id: consultationId, userId }
    });

    if (!consultation) {
      throw new NotFoundException('Consultation not found');
    }

    if (consultation.status !== ConsultationStatus.ACTIVE) {
      throw new BadRequestException('Consultation is not active');
    }

    consultation.status = ConsultationStatus.COMPLETED;
    consultation.endedAt = new Date();
    
    return await this.consultationRepository.save(consultation);
  }
}