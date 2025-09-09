import { Module } from '@nestjs/common';
import { BundleService } from './bundle.service';
import { BundleController } from './bundle.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BundleEntity } from './entities/bundle.entity';

@Module({
  controllers: [BundleController],
  providers: [BundleService],
  imports: [TypeOrmModule.forFeature([BundleEntity])],
  exports: [BundleService],
})
export class BundleModule {}
