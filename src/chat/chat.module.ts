import { Module } from '@nestjs/common';
import {
  firestoreProvider,
  FirestoreShutdown,
} from '@/database/firebase.provider';
import { PrismaService } from '@/database/prisma.service';
import { ChatController } from '@/chat/controllers/chat.controller';
import { UserController } from '@/chat/controllers/user.controller';
import { ChatRepository } from '@/chat/repositories/chat.repository';
import { MessageRepository } from '@/chat/repositories/message.repository';
import { UserRepository } from '@/chat/repositories/user.repository';
import { ChatService } from '@/chat/services/chat.service';
import { MessageService } from '@/chat/services/message.service';
import { UserService } from '@/chat/services/user.service';

@Module({
  controllers: [UserController, ChatController],
  providers: [
    PrismaService,
    firestoreProvider,
    FirestoreShutdown,
    UserRepository,
    ChatRepository,
    MessageRepository,
    UserService,
    ChatService,
    MessageService,
  ],
})
export class ChatModule {}
