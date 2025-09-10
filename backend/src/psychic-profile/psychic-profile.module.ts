import { Module } from '@nestjs/common';
import { PsychicProfileService } from './psychic-profile.service';
import { PsychicProfileController } from './psychic-profile.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PsychicProfileEntity } from './entities/psychic-profile.entity';
import { UserModule } from 'src/user/user.module';
import { SpecialityModule } from 'src/speciality/speciality.module';
import { FileUploadModule } from 'src/file-upload/file-upload.module';
import { WalletModule } from 'src/wallet/wallet.module';

@Module({
  controllers: [PsychicProfileController],
  providers: [PsychicProfileService],
  imports: [
    TypeOrmModule.forFeature([PsychicProfileEntity]),
    UserModule,
    SpecialityModule,
    FileUploadModule,
    WalletModule,
  ],
  exports: [PsychicProfileService],
})
export class PsychicProfileModule {}
