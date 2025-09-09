import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { CreateOrderDto } from './dto/create-order.dto';
import { UpdateOrderDto } from './dto/update-order.dto';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { OrderEntity, PaymentMethod } from './entities/order.entity';
import { UserEntity } from 'src/user/user.entity';
import { BundleService } from 'src/bundle/bundle.service';
import { BundleStatus } from 'src/bundle/entities/bundle.entity';

@Injectable()
export class OrderService {
 


  constructor(
    @InjectRepository(OrderEntity)
    private orderRepository: Repository<OrderEntity>,

    private bundleService: BundleService,
  ) {}

  
 
  /**
   * Create an order
   */
  async createOrder(
    userId: number,
    bundleId: number,
    paymentMethod: PaymentMethod,
    adminUser: UserEntity
  ): Promise<OrderEntity> {
    const bundle = await this.bundleService.findOne({ where: { id: bundleId } });
    if (!bundle) {
      throw new NotFoundException('Bundle not found');
    }

    if (bundle.status !== BundleStatus.ACTIVE) {
      throw new BadRequestException('Bundle is not available for purchase');
    }

    const orderNumber = this.generateOrderNumber();
    const totalCoins = bundle.coinsAmount + bundle.bonusCoins;

    const order = this.orderRepository.create({
      orderNumber,
      userId,
      bundleId,
      coinsAmount: totalCoins,
      amount: bundle.price,
      currency: bundle.currency,
      paymentMethod,
      createdBy: adminUser.id,
    });

    return await this.orderRepository.save(order);
  }

    // Helper methods
    private generateOrderNumber(): string {
      const timestamp = Date.now().toString(36);
      const random = Math.random().toString(36).substr(2, 5);
      return `ORD-${timestamp}-${random}`.toUpperCase();
    }
  
}
