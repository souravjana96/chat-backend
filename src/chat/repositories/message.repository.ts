import { Inject, Injectable } from '@nestjs/common';
import {
  CollectionReference,
  FieldPath,
  FieldValue,
  Firestore,
  Timestamp,
} from 'firebase-admin/firestore';
import { FIRESTORE } from '@/database/firebase.provider';

export interface MessageDoc {
  senderId: string;
  text: string;
  createdAt: Timestamp;
  editedAt: Timestamp | null;
  deleted: boolean;
  readBy: Record<string, Timestamp>;
}

export interface LastSeenDoc {
  messageId: string;
  messageCreatedAt: Timestamp;
  updatedAt: Timestamp;
}

export interface Message extends MessageDoc {
  id: string;
  chatId: string;
}

@Injectable()
export class MessageRepository {
  constructor(@Inject(FIRESTORE) private readonly db: Firestore) {}

  private messages(chatId: string) {
    return this.db
      .collection('chats')
      .doc(chatId)
      .collection('messages') as CollectionReference<MessageDoc>;
  }

  private lastSeen(chatId: string) {
    return this.db
      .collection('chats')
      .doc(chatId)
      .collection('lastSeen') as CollectionReference<LastSeenDoc>;
  }

  async create(
    chatId: string,
    senderId: string,
    text: string,
  ): Promise<Message> {
    const ref = this.messages(chatId).doc();
    await ref.set({
      senderId,
      text,
      createdAt: FieldValue.serverTimestamp(),
      editedAt: null,
      deleted: false,
      readBy: {},
    });
    return (await this.findById(chatId, ref.id)) as Message;
  }

  async findById(chatId: string, messageId: string): Promise<Message | null> {
    const snap = await this.messages(chatId).doc(messageId).get();
    const data = snap.data();
    return data ? { id: snap.id, chatId, ...data } : null;
  }

  async findLatest(chatId: string, limit: number): Promise<Message[]> {
    const snap = await this.messages(chatId)
      .orderBy('createdAt', 'desc')
      .orderBy(FieldPath.documentId(), 'desc')
      .limit(limit)
      .get();
    return snap.docs.map((d) => ({ id: d.id, chatId, ...d.data() })).reverse();
  }

  async markRead(
    chatId: string,
    messageId: string,
    userId: string,
  ): Promise<void> {
    const ref = this.messages(chatId).doc(messageId);
    await this.db.runTransaction(async (tx) => {
      const snap = await tx.get(ref);
      if (snap.data()?.readBy?.[userId]) return;
      tx.update(
        ref,
        new FieldPath('readBy', userId),
        FieldValue.serverTimestamp(),
      );
    });
  }

  async setLastSeen(
    chatId: string,
    userId: string,
    message: Message,
  ): Promise<LastSeenDoc> {
    const ref = this.lastSeen(chatId).doc(userId);
    return this.db.runTransaction(async (tx) => {
      const current = (await tx.get(ref)).data();
      if (
        current &&
        current.messageCreatedAt.toMillis() > message.createdAt.toMillis()
      ) {
        return current;
      }
      const next: LastSeenDoc = {
        messageId: message.id,
        messageCreatedAt: message.createdAt,
        updatedAt: Timestamp.now(),
      };
      tx.set(ref, next);
      return next;
    });
  }

  async updateText(
    chatId: string,
    messageId: string,
    text: string,
  ): Promise<void> {
    await this.messages(chatId).doc(messageId).update({
      text,
      editedAt: FieldValue.serverTimestamp(),
    });
  }

  async softDelete(chatId: string, messageId: string): Promise<void> {
    await this.messages(chatId).doc(messageId).update({
      text: '',
      deleted: true,
      editedAt: FieldValue.serverTimestamp(),
    });
  }
}
