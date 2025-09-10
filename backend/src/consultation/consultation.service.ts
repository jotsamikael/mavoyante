// backend/src/consultation/consultation.service.ts
import { Injectable, NotFoundException, BadRequestException, ForbiddenException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, MoreThan, LessThan } from 'typeorm';
import { ConsultationEntity, ConsultationStatus, ConsultationType } from './entities/consultation.entity';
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

  /**
   * Send a message in a consultation
   */
  async sendMessage(
    consultationId: number,
    sender: 'user' | 'psychic',
    messageData: {
      content: string;
      type?: 'text' | 'image' | 'audio' | 'file';
      userId?: number;
      psychicId?: number;
      coinsCharged?: number;
    }
  ): Promise<MessageEntity> {
    // Verify consultation exists and is active
    const consultation = await this.consultationRepository.findOne({
      where: { id: consultationId }
    });

    if (!consultation) {
      throw new NotFoundException('Consultation not found');
    }

    if (consultation.status !== 'active') {
      throw new BadRequestException('Consultation is not active');
    }

    // Send message using message service
    return await this.messageService.sendMessage({
      consultationId,
      sender: sender as any,
      userId: messageData.userId,
      psychicId: messageData.psychicId,
      type: messageData.type as any || 'text',
      content: messageData.content,
      coinsCharged: messageData.coinsCharged || 0,
    });
  }

  /**
   * Get messages for a consultation
   */
  async getConsultationMessages(consultationId: number): Promise<any[]> {
    // Verify consultation exists
    const consultation = await this.consultationRepository.findOne({
      where: { id: consultationId }
    });

    if (!consultation) {
      throw new NotFoundException('Consultation not found');
    }

    return await this.messageService.getConsultationMessages(consultationId);
  }

  /**
   * Listen to real-time messages for a consultation
   */
  listenToConsultationMessages(consultationId: number, callback: (messages: any[]) => void): void {
    this.messageService.listenToConsultationMessages(consultationId, callback);
  }

  /**
   * Listen to new messages being added to a consultation
   */
  listenToNewMessages(consultationId: number, callback: (message: any) => void): void {
    this.messageService.listenToNewMessages(consultationId, callback);
  }

  /**
   * Send a test message (for testing purposes)
   */
  async sendTestMessage(
    consultationId: number,
    sender: 'user' | 'psychic',
    content: string = 'This is a test message'
  ): Promise<MessageEntity> {
    console.log(`Sending test message to consultation ${consultationId} from ${sender}`);
    
    return await this.messageService.sendTestMessage(
      consultationId,
      sender as any,
      content
    );
  }

  /**
   * Create a test consultation and send a test message
   */
  async createTestConsultationAndMessage(
    userId: number,
    psychicId: number,
    testMessage: string = 'Hello! This is a test consultation message.'
  ): Promise<{ consultation: ConsultationEntity; message: MessageEntity }> {
    try {
      // Create a test consultation
      const consultation = await this.createConsultation(userId, {
        psychicId,
        type: ConsultationType.CHAT,
        question: 'Test consultation for Firebase integration',
        coinsPerMessage: 5,
      });

      // Send a test message
      const message = await this.sendTestMessage(
        consultation.id,
        'user',
        testMessage
      );

      console.log(`Test consultation created with ID: ${consultation.id}`);
      console.log(`Test message sent with ID: ${message.id}`);

      return { consultation, message };
    } catch (error) {
      console.error('Error creating test consultation and message:', error);
      throw error;
    }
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