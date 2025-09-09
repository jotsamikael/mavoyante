import { Module } from '@nestjs/common';
import { WalletService } from './wallet.service';
import { WalletController } from './wallet.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BundleEntity } from 'src/bundle/entities/bundle.entity';
import { OrderEntity } from 'src/order/entities/order.entity';
import { WalletTransactionEntity } from 'src/wallet-transaction/entities/wallet-transaction.entity';
import { WalletEntity } from './entities/wallet.entity';

@Module({
  controllers: [WalletController],
  providers: [WalletService],
  imports: [TypeOrmModule.forFeature([WalletEntity, WalletTransactionEntity, BundleEntity, OrderEntity])],
  exports: [WalletService],
})
export class WalletModule {}
