import { Module, Global } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { FirebaseService } from './firebase.service';
import { FirebaseConfig } from './firebase.config';

@Global()
@Module({
  imports: [ConfigModule],
  providers: [FirebaseConfig, FirebaseService],
  exports: [FirebaseService],
})
export class FirebaseModule {}
