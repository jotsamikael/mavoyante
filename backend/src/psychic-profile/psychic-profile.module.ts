import { Module } from '@nestjs/common';
import { PsychicProfileService } from './psychic-profile.service';
import { PsychicProfileController } from './psychic-profile.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PsychicProfileEntity } from './entities/psychic-profile.entity';
import { UserModule } from 'src/user/user.module';
import { SpecialityModule } from 'src/speciality/speciality.module';
import { UploadedFileModule } from 'src/uploaded-file/uploaded-file.module';
import { FileUploadModule } from 'src/file-upload/file-upload.module';

@Module({
  controllers: [PsychicProfileController],
  providers: [PsychicProfileService],
  imports: [TypeOrmModule.forFeature([PsychicProfileEntity]), UserModule, SpecialityModule, FileUploadModule],
  exports: [PsychicProfileService],
})
export class PsychicProfileModule {}
