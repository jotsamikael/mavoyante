import { Controller, Get, Post, Body, Patch, Param, Delete, ParseIntPipe } from '@nestjs/common';
import { OrderService } from './order.service';
import { CreateOrderDto } from './dto/create-order.dto';
import { UpdateOrderDto } from './dto/update-order.dto';
import { ApiOperation, ApiResponse } from '@nestjs/swagger';
import { CurrentUser } from 'src/auth/decorators/current-user.decorattor';
import { UserEntity } from 'src/user/user.entity';
import { PaymentMethod } from './entities/order.entity';

@Controller('order')
export class OrderController {
  constructor(private readonly orderService: OrderService) {}

  @Post('orders')
  @ApiOperation({ 
    summary: 'Create an order',
    description: 'Create a new order for purchasing a bundle'
  })
  @ApiResponse({ 
    status: 201, 
    description: 'Order created successfully'
  })
  createOrder(
    @Body('bundleId', ParseIntPipe) bundleId: number,
    @Body('paymentMethod') paymentMethod: PaymentMethod,
    @CurrentUser() user: UserEntity,
  ) {
    return this.orderService.createOrder(user.id, bundleId, paymentMethod, user);
  }
}
