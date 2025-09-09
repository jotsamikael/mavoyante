import { Module } from '@nestjs/common';
import { WalletTransactionService } from './wallet-transaction.service';
import { WalletTransactionController } from './wallet-transaction.controller';
import { WalletTransactionEntity } from './entities/wallet-transaction.entity';
import { TypeOrmModule } from '@nestjs/typeorm';

@Module({
  controllers: [WalletTransactionController],
  providers: [WalletTransactionService],
  imports: [TypeOrmModule.forFeature([WalletTransactionEntity])],
  exports: [WalletTransactionService],
})
export class WalletTransactionModule {}
