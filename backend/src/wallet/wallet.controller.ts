import { 
  Controller, 
  Get, 
  Post, 
  Body, 
  Patch, 
  Param, 
  Delete, 
  UseGuards, 
  ParseIntPipe,
  Query,
   
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { WalletService } from './wallet.service';
import { CreateWalletDto } from './dto/create-wallet.dto';
import { UpdateWalletDto } from './dto/update-wallet.dto';
import { TransactionResponseDto } from './dto/transaction-response.dto';
import { JwtAuthGuard } from 'src/auth/guards/jwt-auth.guard';
import { RolesGuard } from 'src/auth/guards/roles-guard';
import { Roles } from 'src/auth/decorators/role.decorators';
import { CurrentUser, CurrentUser as CurrentUserDecorator } from 'src/auth/decorators/current-user.decorattor';
import { UserEntity, UserRole } from 'src/user/user.entity';
import { BundleResponseDto } from 'src/bundle/dto/bundle-response.dto';
import { BundleEntity } from 'src/bundle/entities/bundle.entity';
import { PaymentMethod } from 'src/order/entities/order.entity';
import { WalletResponseDto } from './dto/WalletResponse.dto';


@ApiTags('wallet')
@Controller('wallet')
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiBearerAuth('JWT-auth')
export class WalletController {
  constructor(private readonly walletService: WalletService) {}

  @Post()
  @Roles(UserRole.ADMIN)
  @ApiOperation({ 
    summary: 'Create a new wallet',
    description: 'Admin-only endpoint to create a wallet for a user'
  })
  @ApiResponse({ 
    status: 201, 
    description: 'Wallet created successfully', 
    type: WalletResponseDto 
  })
  create(
    @Body() createWalletDto: CreateWalletDto,
    @CurrentUserDecorator() adminUser: UserEntity,
  ): Promise<WalletResponseDto> {
    return this.walletService.createWallet(createWalletDto, adminUser);
  }

  @Get('my-wallet')
  @ApiOperation({ 
    summary: 'Get current user wallet',
    description: 'Get wallet information for the authenticated user'
  })
  @ApiResponse({ 
    status: 200, 
    description: 'Wallet retrieved successfully', 
    type: WalletResponseDto 
  })
  getMyWallet(@CurrentUser() user: UserEntity): Promise<WalletResponseDto> {
    return this.walletService.getWalletByUserId(user.id);
  }

  @Get('user/:userId')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ 
    summary: 'Get wallet by user ID',
    description: 'Admin-only endpoint to get wallet for any user'
  })
  @ApiResponse({ 
    status: 200, 
    description: 'Wallet retrieved successfully', 
    type: WalletResponseDto 
  })
  getWalletByUserId(@Param('userId', ParseIntPipe) userId: number): Promise<WalletResponseDto> {
    return this.walletService.getWalletByUserId(userId);
  }

  @Get(':id')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ 
    summary: 'Get wallet by ID',
    description: 'Admin-only endpoint to get wallet by wallet ID'
  })
  @ApiResponse({ 
    status: 200, 
    description: 'Wallet retrieved successfully', 
    type: WalletResponseDto 
  })
  getWalletById(@Param('id', ParseIntPipe) id: number): Promise<WalletResponseDto> {
    return this.walletService.getWalletById(id);
  }

  @Patch(':id')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ 
    summary: 'Update wallet',
    description: 'Admin-only endpoint to update wallet information'
  })
  @ApiResponse({ 
    status: 200, 
    description: 'Wallet updated successfully', 
    type: WalletResponseDto 
  })
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateWalletDto: UpdateWalletDto,
    @CurrentUser() adminUser: UserEntity,
  ): Promise<WalletResponseDto> {
    return this.walletService.updateWallet(id, updateWalletDto, adminUser);
  }

 
  @Post('welcome-bonus/:userId')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ 
    summary: 'Add welcome bonus',
    description: 'Admin-only endpoint to add welcome bonus to a user'
  })
  @ApiResponse({ 
    status: 200, 
    description: 'Welcome bonus added successfully'
  })
  addWelcomeBonus(
    @Param('userId', ParseIntPipe) userId: number,
    @Body('amount') amount: number = 50,
  ): Promise<void> {
    return this.walletService.addWelcomeBonus(userId, amount);
  }
}
