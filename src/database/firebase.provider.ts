import {
  Inject,
  Injectable,
  Logger,
  OnApplicationShutdown,
  Provider,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { cert, getApps, initializeApp } from 'firebase-admin/app';
import { Firestore, getFirestore } from 'firebase-admin/firestore';

export const FIRESTORE = Symbol('FIRESTORE');

export const firestoreProvider: Provider<Firestore> = {
  provide: FIRESTORE,
  inject: [ConfigService],
  useFactory: (config: ConfigService) => {
    const app =
      getApps()[0] ??
      initializeApp({
        credential: cert({
          projectId: config.getOrThrow<string>('FIREBASE_PROJECT_ID'),
          clientEmail: config.getOrThrow<string>('FIREBASE_CLIENT_EMAIL'),
          privateKey: config
            .getOrThrow<string>('FIREBASE_PRIVATE_KEY')
            .replace(/\\n/g, '\n'),
        }),
      });
    return getFirestore(app);
  },
};

@Injectable()
export class FirestoreShutdown implements OnApplicationShutdown {
  private readonly logger = new Logger(FirestoreShutdown.name);

  constructor(@Inject(FIRESTORE) private readonly db: Firestore) {}

  async onApplicationShutdown(signal?: string): Promise<void> {
    await this.db.terminate();
    this.logger.log(`Firestore connection closed (${signal ?? 'shutdown'})`);
  }
}
