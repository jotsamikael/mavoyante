import { Module, OnModuleInit } from '@nestjs/common';

import { TypeOrmModule } from '@nestjs/typeorm';
import { SpecialtyEntity } from './entities/speciality.entity';
import { SpecialityService } from './speciality.service';
import { SpecialityController } from './speciality.controller';

@Module({
  controllers: [SpecialityController],
  providers: [SpecialityService],
  imports: [TypeOrmModule.forFeature([SpecialtyEntity])],
  exports: [SpecialityService],
})
export class SpecialityModule implements OnModuleInit {
  constructor(private readonly specialtyService: SpecialityService) {}

  async onModuleInit() {
    await this.specialtyService.seedDefaultSpecialties();
  }}
