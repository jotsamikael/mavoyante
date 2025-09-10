import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { FindManyOptions, Repository } from 'typeorm';
import { MessageEntity, MessageSender, MessageType } from './entities/message.entity';
import { FirebaseService } from '../firebase/firebase.service';
import { WalletService } from '../wallet/wallet.service';

@Injectable()
export class MessageService {
  constructor(
    @InjectRepository(MessageEntity) private messageRepository: Repository<MessageEntity>,
    private firebaseService: FirebaseService,
    private walletService: WalletService,
  ) {}

 

  /**
   * Send a message and store it in both database and Firebase
   */
  async sendMessage(messageData: {
    consultationId: number;
    sender: MessageSender;
    userId?: number;
    psychicId?: number;
    type: MessageType;
    content: string;
    coinsCharged?: number;
    metadata?: Record<string, any>;
  }): Promise<MessageEntity> {
    try {
      // Create message entity
      const message = this.messageRepository.create({
        ...messageData,
        readAt: undefined,
      });

      // Save to database
      const savedMessage = await this.messageRepository.save(message);

      // If psychic is sending a message, handle wallet transactions
      if (messageData.sender === MessageSender.PSYCHIC && messageData.userId && messageData.psychicId && messageData.coinsCharged && messageData.coinsCharged > 0) {
        // Deduct coins from user's wallet
        await this.walletService.deductCoins(
          messageData.userId,
          messageData.coinsCharged,
          `Message from psychic in consultation ${messageData.consultationId}`,
          'consultation_message'
        );

        // Credit psychic's wallet
        await this.walletService.creditPsychicForMessage(
          messageData.psychicId,
          messageData.consultationId,
          messageData.coinsCharged,
          savedMessage.id
        );
      }

      // Store in Firebase for real-time updates
      const firebaseMessageData = {
        id: savedMessage.id,
        consultationId: savedMessage.consultationId,
        sender: savedMessage.sender,
        userId: savedMessage.userId,
        psychicId: savedMessage.psychicId,
        type: savedMessage.type,
        content: savedMessage.content,
        coinsCharged: savedMessage.coinsCharged,
        readAt: savedMessage.readAt,
        metadata: savedMessage.metadata,
        createdAt: savedMessage.createdAt,
        updatedAt: savedMessage.updatedAt,
      };

      // Push to Firebase under consultation messages
      await this.firebaseService.pushData(
        `consultations/${messageData.consultationId}/messages`,
        firebaseMessageData
      );

      console.log(`Message sent and stored in Firebase for consultation ${messageData.consultationId}`);
      return savedMessage;
    } catch (error) {
      console.error('Error sending message:', error);
      throw error;
    }
  }

  /**
   * Get messages for a consultation from Firebase (real-time)
   */
  async getConsultationMessages(consultationId: number): Promise<any[]> {
    try {
      const messages = await this.firebaseService.getData(`consultations/${consultationId}/messages`);
      return messages ? Object.values(messages) : [];
    } catch (error) {
      console.error('Error getting consultation messages:', error);
      throw error;
    }
  }

  /**
   * Listen to real-time messages for a consultation
   */
  listenToConsultationMessages(consultationId: number, callback: (messages: any[]) => void): void {
    this.firebaseService.onDataChange(`consultations/${consultationId}/messages`, (data) => {
      const messages = data ? Object.values(data) : [];
      callback(messages);
    });
  }

  /**
   * Listen to new messages being added to a consultation
   */
  listenToNewMessages(consultationId: number, callback: (message: any) => void): void {
    this.firebaseService.onChildAdded(`consultations/${consultationId}/messages`, (snapshot) => {
      callback({
        id: snapshot.key,
        ...snapshot.val(),
      });
    });
  }

  /**
   * Mark message as read
   */
  async markMessageAsRead(messageId: number): Promise<void> {
    try {
      // Update in database
      await this.messageRepository.update(messageId, {
        readAt: new Date(),
      });

      // Update in Firebase
      const message = await this.messageRepository.findOne({ where: { id: messageId } });
      if (message) {
        // Find the message in Firebase and update it
        const messages = await this.firebaseService.getData(`consultations/${message.consultationId}/messages`);
        if (messages) {
          const messageKey = Object.keys(messages).find(key => messages[key].id === messageId);
          if (messageKey) {
            await this.firebaseService.updateData(
              `consultations/${message.consultationId}/messages/${messageKey}`,
              { readAt: new Date().toISOString() }
            );
          }
        }
      }
    } catch (error) {
      console.error('Error marking message as read:', error);
      throw error;
    }
  }

  /**
   * Send a test message (for testing purposes)
   */
  async sendTestMessage(consultationId: number, sender: MessageSender, content: string): Promise<MessageEntity> {
    const testMessage = {
      consultationId,
      sender,
      type: MessageType.TEXT,
      content,
      coinsCharged: 0,
      metadata: {
        isTestMessage: true,
        testTimestamp: new Date().toISOString(),
      },
    };

    return await this.sendMessage(testMessage);
  }

  save(message: MessageEntity) {
    return this.messageRepository.save(message);
  }

  find(arg0: FindManyOptions<MessageEntity>): Promise<MessageEntity[]> {
    return this.messageRepository.find(arg0);
  }

  create(arg0: MessageEntity) {
    return this.messageRepository.create(arg0);
  }
}
