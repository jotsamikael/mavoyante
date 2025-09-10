import { MiddlewareConsumer, Module, NestModule } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { UserController } from './user/user.controller';
import { UserService } from './user/user.service';
import { UserModule } from './user/user.module';
import { ConfigModule, ConfigService } from '@nestjs/config';
import * as joi from 'joi'
import appConfig from './config/appConfig';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from './auth/auth.module';
import { UserEntity } from './user/user.entity';
import { ThrottlerModule } from '@nestjs/throttler';
import { CacheModule } from '@nestjs/cache-manager';
import { FileUploadModule } from './file-upload/file-upload.module';
import { EventsModule } from './events/events.module';
import { LoggerMiddleware } from './common/middleware/logger.middleware';

import { RoleModule } from './role/role.module';
import { ReviewModule } from './review/review.module';

import { UploadedFileModule } from './uploaded-file/uploaded-file.module';
import { UploadedFileEntity } from './uploaded-file/uploaded-file.entity';
import { ReviewEntity } from './review/review.entity';

import { EmailModule } from './email/email.module';

import { EmailVerificationModule } from './email-verification/email-verification.module';
import { EmailVerificationEntity } from './email-verification/email-verification.entity';
import { PsychicProfileModule } from './psychic-profile/psychic-profile.module';
import { WalletModule } from './wallet/wallet.module';
import { WalletTransactionModule } from './wallet-transaction/wallet-transaction.module';
import { BundleModule } from './bundle/bundle.module';
import { OrderModule } from './order/order.module';
import { BundleEntity } from './bundle/entities/bundle.entity';
import { OrderEntity } from './order/entities/order.entity';
import { PsychicProfileEntity } from './psychic-profile/entities/psychic-profile.entity';
import { WalletTransactionEntity } from './wallet-transaction/entities/wallet-transaction.entity';
import { WalletEntity } from './wallet/entities/wallet.entity';
import { UserRoleEntity } from './role/userRole.entity';
import { SpecialityModule } from './speciality/speciality.module';
import { PsychicSpecialtyEntity } from './psychic-profile/entities/psychic-specialty.entity';
import { SpecialtyEntity } from './speciality/entities/speciality.entity';
import { ConsultationModule } from './consultation/consultation.module';
import { MessageModule } from './message/message.module';
import { FirebaseModule } from './firebase/firebase.module';
import { ConsultationEntity } from './consultation/entities/consultation.entity';
import { MessageEntity } from './message/entities/message.entity';

@Module({
  imports: [
    EmailModule,
    // Configuration Module - Load first
    ConfigModule.forRoot({
      isGlobal: true,
      validationSchema: joi.object({
        DB_HOST: joi.string().default('localhost'),
        DB_PORT: joi.number().default(3306),
        DB_USERNAME: joi.string().required(),
        DB_PASSWORD: joi.string().allow('').default(''),
        DB_DATABASE: joi.string().required(),
        PORT: joi.number().default(3000),
        NODE_ENV: joi.string().valid('development', 'production', 'test').default('development'),
      }),
      load: [appConfig]
    }),
    //Caching
    CacheModule.register({
      isGlobal: true,
      ttl: 30000,
      max: 100
    }),
    //Rate limiting
    ThrottlerModule.forRoot([
      {ttl: 60000,
        limit:5
      }
    ]),
    //ORM - Use ConfigService to get environment variables
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: (configService: ConfigService) => ({
        type: 'mysql',
        host: configService.get<string>('DB_HOST'),
        port: configService.get<number>('DB_PORT'),
        username: configService.get<string>('DB_USERNAME'),
        password: configService.get<string>('DB_PASSWORD'),
        database: configService.get<string>('DB_DATABASE'),
        entities: [ 
          UserEntity,
          EmailVerificationEntity,UploadedFileEntity,
          ReviewEntity,
          PsychicProfileEntity,
          WalletEntity,
          WalletTransactionEntity,
          BundleEntity,
          OrderEntity,
          UserRoleEntity,
          SpecialtyEntity, // Add this
          PsychicSpecialtyEntity, // Add this
          ConsultationEntity,
          MessageEntity
        ],
        synchronize: configService.get<string>('NODE_ENV') === 'development', // Only in dev mode
        logging: configService.get<string>('NODE_ENV') === 'development',
      }),
      inject: [ConfigService],
    }),
    UserModule, AuthModule, SpecialityModule,
    FileUploadModule, EventsModule,
     RoleModule, ReviewModule, 
     EmailVerificationModule, 
     UploadedFileModule, EmailModule, EmailVerificationModule, PsychicProfileModule, WalletModule, WalletTransactionModule, BundleModule, OrderModule, SpecialityModule, ConsultationModule, MessageModule, FirebaseModule
  ],
  controllers: [AppController, UserController],
  providers: [AppService],
})
export class AppModule implements NestModule{
  configure(consumer: MiddlewareConsumer) {
   // Apply middleware for all routes
    consumer.apply(LoggerMiddleware).forRoutes('*');
  }
}
