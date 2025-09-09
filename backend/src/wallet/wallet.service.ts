// backend/src/wallet/wallet.service.ts
import { 
  Injectable, 
  NotFoundException, 
  ConflictException, 
  BadRequestException,
  Inject 
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource } from 'typeorm';
import { UserEntity } from 'src/user/user.entity';
import { CreateWalletDto } from './dto/create-wallet.dto';
import { UpdateWalletDto } from './dto/update-wallet.dto';
import { TransactionResponseDto } from './dto/transaction-response.dto';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { Cache } from 'cache-manager';
import { BundleResponseDto } from 'src/bundle/dto/bundle-response.dto';
import { BundleEntity, BundleStatus } from 'src/bundle/entities/bundle.entity';
import { OrderEntity, PaymentMethod, OrderStatus } from 'src/order/entities/order.entity';
import { WalletTransactionEntity, TransactionType, ReferenceType } from 'src/wallet-transaction/entities/wallet-transaction.entity';
import { WalletResponseDto } from './dto/WalletResponse.dto';
import { WalletEntity } from './entities/wallet.entity';

@Injectable()
export class WalletService {
 
  
  constructor(
    @InjectRepository(WalletEntity)
    private walletRepository: Repository<WalletEntity>,
    @InjectRepository(WalletTransactionEntity)
    private transactionRepository: Repository<WalletTransactionEntity>,
    
    private dataSource: DataSource,
    @Inject(CACHE_MANAGER) private cacheManager: Cache,
  ) {}

  /**
   * Create a new wallet for a user
   */
  async createWallet(createWalletDto: CreateWalletDto, user: UserEntity): Promise<WalletResponseDto> {
    // Check if wallet already exists
    const existingWallet = await this.walletRepository.findOne({
      where: { userId: createWalletDto.userId }
    });

    if (existingWallet) {
      throw new ConflictException('Wallet already exists for this user');
    }

    const wallet = this.walletRepository.create({
      userId: createWalletDto.userId,
      coinsBalance: createWalletDto.initialBalance || 0,
      adminNotes: createWalletDto.adminNotes,
      createdBy: user.id,
    });

    const savedWallet = await this.walletRepository.save(wallet);

    // If initial balance is provided, create a transaction
    if (createWalletDto.initialBalance && createWalletDto.initialBalance > 0) {
      await this.addTransaction(
        savedWallet.id,
        TransactionType.ADMIN_ADJUST,
        createWalletDto.initialBalance,
        ReferenceType.ADMIN,
        user.id,
        'Initial wallet balance',
        createWalletDto.initialBalance,
        { initialBalance: true }
      );
    }

    // Load the wallet with user relation for mapping
    const walletWithUser = await this.walletRepository.findOne({
      where: { id: savedWallet.id },
      relations: ['user']
    });

    if (!walletWithUser) {
      throw new NotFoundException('Wallet not found after creation');
    }

    return this.mapToWalletResponseDto(walletWithUser);
  }

  /**
   * Get wallet by user ID
   */
  async getWalletByUserId(userId: number): Promise<WalletResponseDto> {
    const wallet = await this.walletRepository.findOne({
      where: { userId },
      relations: ['user'],
    });

    if (!wallet) {
      throw new NotFoundException('Wallet not found for this user');
    }

    return this.mapToWalletResponseDto(wallet);
  }

  /**
   * Get wallet by ID
   */
  async getWalletById(walletId: number): Promise<WalletResponseDto> {
    const wallet = await this.walletRepository.findOne({
      where: { id: walletId },
      relations: ['user'],
    });

    if (!wallet) {
      throw new NotFoundException('Wallet not found');
    }

    return this.mapToWalletResponseDto(wallet);
  }

  /**
   * Update wallet
   */
  async updateWallet(walletId: number, updateWalletDto: UpdateWalletDto, adminUser: UserEntity): Promise<WalletResponseDto> {
    const wallet = await this.walletRepository.findOne({ where: { id: walletId } });

    if (!wallet) {
      throw new NotFoundException('Wallet not found');
    }

    Object.assign(wallet, updateWalletDto);
    wallet.updatedBy = adminUser.id;

    const updatedWallet = await this.walletRepository.save(wallet);
    return this.mapToWalletResponseDto(updatedWallet);
  }

  /**
   * Add transaction to wallet (with balance update)
   */
  async addTransaction(
    walletId: number,
    type: TransactionType,
    coinsDelta: number,
    referenceType: ReferenceType,
    referenceId: number,
    note: string,
    amountPaid: number = 0,
    metadata: Record<string, any> = {},
    externalTransactionId: string = ''
  ): Promise<WalletTransactionEntity> {
    return await this.dataSource.transaction(async manager => {
      // Lock wallet for update
      const wallet = await manager.findOne(WalletEntity, {
        where: { id: walletId },
        lock: { mode: 'pessimistic_write' }
      });

      if (!wallet) {
        throw new NotFoundException('Wallet not found');
      }

      // Calculate new balance
      const newBalance = wallet.coinsBalance + coinsDelta;

      if (newBalance < 0) {
        throw new BadRequestException('Insufficient funds');
      }

      // Create transaction record
      const transaction = manager.create(WalletTransactionEntity, {
        walletId,
        type,
        coinsDelta,
        amountPaid,
        referenceType,
        referenceId,
        note,
        externalTransactionId,
        metadata,
        balanceAfter: newBalance,
      });

      const savedTransaction = await manager.save(transaction);

      // Update wallet balance and totals
      wallet.coinsBalance = newBalance;
      
      if (coinsDelta > 0) {
        wallet.totalCoinsEarned += coinsDelta;
      } else {
        wallet.totalCoinsSpent += Math.abs(coinsDelta);
      }

      if (amountPaid) {
        wallet.totalAmountPaid += amountPaid;
      }

      await manager.save(wallet);

      // Clear cache
      await this.clearWalletCache(walletId);

      return savedTransaction;
    });
  }

  /*
   * Check if user has enough coins
   */
  async hasEnoughCoins(userId: number, coinsCharged: number) {
    const wallet = await this.walletRepository.findOne({ where: { userId } });
    if (!wallet) {
      throw new NotFoundException('Wallet not found');
    }
    return wallet.coinsBalance >= coinsCharged;
  }

  

  /**
   * Process successful payment
   */
  async processPayment(orderId: number, externalPaymentId: string): Promise<void> {
    await this.dataSource.transaction(async manager => {
      const order = await manager.findOne(OrderEntity, { where: { id: orderId } });
      if (!order) {
        throw new NotFoundException('Order not found');
      }

      if (order.status !== OrderStatus.PENDING) {
        throw new BadRequestException('Order is not in pending status');
      }

      // Update order status
      order.status = OrderStatus.COMPLETED;
      order.externalPaymentId = externalPaymentId;
      order.paidAt = new Date();
      await manager.save(order);

      // Get user's wallet
      const wallet = await manager.findOne(WalletEntity, { where: { userId: order.userId } });
      if (!wallet) {
        throw new NotFoundException('User wallet not found');
      }

      // Add coins to wallet
      await this.addTransaction(
        wallet.id,
        TransactionType.BUNDLE_CREDIT,
        order.coinsAmount,
        ReferenceType.ORDER,
        order.id,
        `Bundle purchase: ${order.bundle.name}`,
        order.amount,
        { bundleId: order.bundleId, orderNumber: order.orderNumber },
        externalPaymentId
      );

      // Update bundle purchase count
      await manager.increment(BundleEntity, { id: order.bundleId }, 'purchaseCount', 1);

      // Mark order as credited
      order.creditedAt = new Date();
      await manager.save(order);
    });
  }

  /**
   * Add welcome bonus to new user
   */
  async addWelcomeBonus(userId: number, bonusAmount: number = 50): Promise<void> {
    const wallet = await this.walletRepository.findOne({ where: { userId } });
    if (!wallet) {
      throw new NotFoundException('Wallet not found');
    }

    await this.addTransaction(
      wallet.id,
      TransactionType.SIGNUP_BONUS,
      bonusAmount,
      ReferenceType.PROMO,
      bonusAmount,
      'Welcome bonus for new user',
      bonusAmount,
      { welcomeBonus: true }
    );
  }

  /**
   * Charge for psychic message
   */
  async chargeForMessage(
    userId: number,
    psychicId: number,
    consultationId: number,
    coinsPerMessage: number,
    messageId: number
  ): Promise<void> {
    const wallet = await this.walletRepository.findOne({ where: { userId } });
    if (!wallet) {
      throw new NotFoundException('Wallet not found');
    }

    if (wallet.coinsBalance < coinsPerMessage) {
      throw new BadRequestException('Insufficient funds for message');
    }

    await this.addTransaction(
      wallet.id,
      TransactionType.MESSAGE_DEBIT,
      -coinsPerMessage,
      ReferenceType.MESSAGE,
      messageId,
      `Message charge for psychic consultation`,
      undefined,
      { psychicId, consultationId, coinsPerMessage }
    );
  }

  /**
   * Credit psychic for message
   */
  async creditPsychicForMessage(
    psychicUserId: number,
    consultationId: number,
    coinsEarned: number,
    messageId: number
  ): Promise<void> {
    const wallet = await this.walletRepository.findOne({ where: { userId: psychicUserId } });
    if (!wallet) {
      throw new NotFoundException('Psychic wallet not found');
    }

    await this.addTransaction(
      wallet.id,
      TransactionType.MESSAGE_CREDIT,
      coinsEarned,
      ReferenceType.MESSAGE,
      messageId,
      `Earnings from psychic consultation`,
      coinsEarned,
      { consultationId, messageId, coinsEarned }
    );
  }

  /**
   * Deduct coins from wallet
   */

  async deductCoins(userId: number, coinsCharged: number, arg2: string, arg3: string) {
    await this.dataSource.transaction(async manager => {
      const wallet = await manager.findOne(WalletEntity, { where: { userId } });
      if (!wallet) {
        throw new NotFoundException('Wallet not found');
      }
      wallet.coinsBalance -= coinsCharged;
      await manager.save(wallet);
    });
    const wallet = await this.walletRepository.findOne({ where: { userId } });
    if (!wallet) {
      throw new NotFoundException('Wallet not found');
    }
    wallet.coinsBalance -= coinsCharged;
    await this.walletRepository.save(wallet);
  }

  private mapToWalletResponseDto(wallet: WalletEntity): WalletResponseDto {
    return {
      id: wallet.id,
      userId: wallet.userId,
      coinsBalance: wallet.coinsBalance,
      totalCoinsEarned: wallet.totalCoinsEarned,
      totalCoinsSpent: wallet.totalCoinsSpent,
      totalAmountPaid: wallet.totalAmountPaid,
      isActive: wallet.isActive,
      adminNotes: wallet.adminNotes,
      user: {
        id: wallet.user.id,
        firstName: wallet.user.firstName,
        lastName: wallet.user.lastName,
        email: wallet.user.email,
      },
      createdAt: wallet.createdAt,
      updatedAt: wallet.updatedAt,
    };
  }

 



  private async clearWalletCache(walletId: number): Promise<void> {
    const cacheKeys = ['bundles_active'];
    for (const key of cacheKeys) {
      await this.cacheManager.del(key);
    }
  }
}