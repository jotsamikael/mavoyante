import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as admin from 'firebase-admin';
import * as path from 'path';

@Injectable()
export class FirebaseConfig {
  private firebaseApp: admin.app.App;

  constructor(private configService: ConfigService) {
    this.initializeFirebase();
  }

  private initializeFirebase() {
    try {
      // Option 1: Using service account file
      const serviceAccountPath = path.join(
        process.cwd(),
        'firebase-service-account.json'
      );
      
      this.firebaseApp = admin.initializeApp({
        credential: admin.credential.cert(serviceAccountPath),
        databaseURL: this.configService.get<string>('FIREBASE_DATABASE_URL'),
      });

      // Option 2: Using environment variables (recommended for production)
      // this.firebaseApp = admin.initializeApp({
      //   credential: admin.credential.cert({
      //     projectId: this.configService.get<string>('FIREBASE_PROJECT_ID'),
      //     clientEmail: this.configService.get<string>('FIREBASE_CLIENT_EMAIL'),
      //     privateKey: this.configService.get<string>('FIREBASE_PRIVATE_KEY')?.replace(/\\n/g, '\n'),
      //   }),
      //   databaseURL: this.configService.get<string>('FIREBASE_DATABASE_URL'),
      // });

      console.log('Firebase Admin SDK initialized successfully');
    } catch (error) {
      console.error('Error initializing Firebase Admin SDK:', error);
    }
  }

  getApp(): admin.app.App {
    return this.firebaseApp;
  }

  getDatabase(): admin.database.Database {
    return this.firebaseApp.database();
  }
}