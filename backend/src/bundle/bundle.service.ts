import { BadRequestException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { Cache } from 'cache-manager';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { BundleEntity, BundleStatus } from './entities/bundle.entity';
import { OrderEntity, PaymentMethod } from 'src/order/entities/order.entity';
import { UserEntity } from 'src/user/user.entity';
import { BundleResponseDto } from './dto/bundle-response.dto';

@Injectable()
export class BundleService {
 
  constructor(
    @InjectRepository(BundleEntity)
    private bundleRepository: Repository<BundleEntity>,

    @Inject(CACHE_MANAGER) private cacheManager: Cache,

  ) {}


  /**
   * Create a bundle
   */
  async createBundle(bundleData: Partial<BundleEntity>, adminUser: UserEntity): Promise<BundleResponseDto> {
    const bundle = this.bundleRepository.create({
      ...bundleData,
      createdBy: adminUser.id,
    });

    const savedBundle = await this.bundleRepository.save(bundle);
    return this.mapToBundleResponseDto(savedBundle);
  }

  /**
   * Get all active bundles
   */
  async getActiveBundles(): Promise<BundleResponseDto[]> {
    const cacheKey = 'bundles_active';
    const cached = await this.cacheManager.get<BundleResponseDto[]>(cacheKey);
    
    if (cached) {
      return cached;
    }

    const bundles = await this.bundleRepository.find({
      where: { 
        status: BundleStatus.ACTIVE,
      },
      order: { price: 'ASC' },
    });

    const result = bundles.map(bundle => this.mapToBundleResponseDto(bundle));
    
    // Cache for 10 minutes
    await this.cacheManager.set(cacheKey, result, 600000);
    
    return result;
  }



  findOne(arg0: { where: { id: number; }; }): Promise<BundleEntity | null> {
    return this.bundleRepository.findOne({ where: arg0.where });
  }

  private mapToBundleResponseDto(bundle: BundleEntity): BundleResponseDto {
    return {
      id: bundle.id,
      name: bundle.name,
      description: bundle.description,
      coinsAmount: bundle.coinsAmount,
      price: bundle.price,
      currency: bundle.currency,
      bonusCoins: bundle.bonusCoins,
      discountPercentage: bundle.discountPercentage,
      status: bundle.status,
      purchaseCount: bundle.purchaseCount,
      maxPurchases: bundle.maxPurchases,
      availableFrom: bundle.availableFrom,
      availableUntil: bundle.availableUntil,
      metadata: bundle.metadata,
      createdAt: bundle.createdAt,
      updatedAt: bundle.updatedAt,
    };
  }
  
}



