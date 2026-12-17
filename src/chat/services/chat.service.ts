import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import {
  ChatRepository,
  ChatWithMembers,
} from '@/chat/repositories/chat.repository';
import { UserRepository } from '@/chat/repositories/user.repository';

export interface ChatResponse {
  chatId: string;
  memberIds: string[];
  createdAt: Date;
}

export const toChatResponse = (chat: ChatWithMembers): ChatResponse => ({
  chatId: chat.id,
  memberIds: chat.members.map((m) => m.userId),
  createdAt: chat.createdAt,
});

export interface CreateChatResponse {
  chatId: string;
}

@Injectable()
export class ChatService {
  constructor(
    private readonly chatRepository: ChatRepository,
    private readonly userRepository: UserRepository,
  ) {}

  async createOrGet(
    userAId: string,
    userBId: string,
  ): Promise<CreateChatResponse> {
    if (userAId === userBId) {
      throw new BadRequestException('userAId and userBId must be different');
    }

    const [userA, userB] = await Promise.all([
      this.userRepository.findById(userAId),
      this.userRepository.findById(userBId),
    ]);
    if (!userA || !userB) {
      throw new NotFoundException('One or both users do not exist');
    }

    const directKey = [userAId, userBId].sort().join(':');

    const existing = await this.chatRepository.findByDirectKey(directKey);
    if (existing) return { chatId: existing.id };

    try {
      const chat = await this.chatRepository.createDirect(directKey, [
        userAId,
        userBId,
      ]);
      return { chatId: chat.id };
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        const chat = await this.chatRepository.findByDirectKey(directKey);
        if (chat) return { chatId: chat.id };
      }
      throw error;
    }
  }

  async assertChatExists(chatId: string): Promise<void> {
    if (!(await this.chatRepository.findById(chatId))) {
      throw new NotFoundException('Chat not found');
    }
  }

  async assertMember(chatId: string, userId: string): Promise<void> {
    await this.assertChatExists(chatId);
    if (!(await this.chatRepository.isMember(chatId, userId))) {
      throw new ForbiddenException('User is not a member of this chat');
    }
  }
}
