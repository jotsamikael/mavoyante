import { Controller, Get, Post, Body, Patch, Param, Delete, ParseIntPipe } from '@nestjs/common';
import { BundleService } from './bundle.service';
import { CreateBundleDto } from './dto/create-bundle.dto';
import { UpdateBundleDto } from './dto/update-bundle.dto';
import { ApiOperation, ApiResponse } from '@nestjs/swagger';
import { Roles } from 'src/auth/decorators/role.decorators';
import { PaymentMethod } from 'src/order/entities/order.entity';
import { UserRole, UserEntity } from 'src/user/user.entity';
import { BundleResponseDto } from './dto/bundle-response.dto';
import { BundleEntity } from './entities/bundle.entity';
import { CurrentUser } from 'src/auth/decorators/current-user.decorattor';

@Controller('bundle')
export class BundleController {
  constructor(private readonly bundleService: BundleService) {}

  @Get('bundles/active')
  @ApiOperation({ 
    summary: 'Get active bundles',
    description: 'Get all active coin bundles available for purchase'
  })
  @ApiResponse({ 
    status: 200, 
    description: 'Active bundles retrieved successfully', 
    type: [BundleResponseDto] 
  })
  getActiveBundles(): Promise<BundleResponseDto[]> {
    return this.bundleService.getActiveBundles();
  }

  @Post('bundles')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ 
    summary: 'Create a new bundle',
    description: 'Admin-only endpoint to create a new coin bundle'
  })
  @ApiResponse({ 
    status: 201, 
    description: 'Bundle created successfully', 
    type: BundleResponseDto 
  })
  createBundle(
    @Body() bundleData: Partial<BundleEntity>,
    @CurrentUser() adminUser: UserEntity,
  ): Promise<BundleResponseDto> {
    return this.bundleService.createBundle(bundleData, adminUser);
  }

 
}
