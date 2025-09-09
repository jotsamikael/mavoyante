import { Injectable } from '@nestjs/common';
import { CreateWalletTransactionDto } from './dto/create-wallet-transaction.dto';
import { UpdateWalletTransactionDto } from './dto/update-wallet-transaction.dto';
import { InjectRepository } from '@nestjs/typeorm';
import { TransactionResponseDto } from 'src/wallet/dto/transaction-response.dto';
import { Repository } from 'typeorm';
import { WalletTransactionEntity } from './entities/wallet-transaction.entity';

@Injectable()
export class WalletTransactionService {

  constructor(
    @InjectRepository(WalletTransactionEntity)
    private walletTransactionRepository: Repository<WalletTransactionEntity>,
  ) {}

  /**
   * Get wallet transactions
   */
  async getWalletTransactions(walletId: number, page: number = 1, limit: number = 20): Promise<{
    transactions: TransactionResponseDto[];
    total: number;
    page: number;
    limit: number;
  }> {
    const [transactions, total] = await this.walletTransactionRepository.findAndCount({
      where: { walletId },
      order: { createdAt: 'DESC' },
      skip: (page - 1) * limit,
      take: limit,
    });

    return {
      transactions: transactions.map(t => this.mapToTransactionResponseDto(t)),
      total,
      page,
      limit,
    };
  }


  private mapToTransactionResponseDto(transaction: WalletTransactionEntity): TransactionResponseDto {
    return {
      id: transaction.id,
      walletId: transaction.walletId,
      type: transaction.type,
      coinsDelta: transaction.coinsDelta,
      amountPaid: transaction.amountPaid,
      referenceType: transaction.referenceType,
      referenceId: transaction.referenceId,
      note: transaction.note,
      externalTransactionId: transaction.externalTransactionId,
      metadata: transaction.metadata,
      balanceAfter: transaction.balanceAfter,
      isLocked: transaction.isLocked,
      lockedAt: transaction.lockedAt,
      settledAt: transaction.settledAt,
      createdAt: transaction.createdAt,
    };
  }
}
