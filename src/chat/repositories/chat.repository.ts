import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '@/database/prisma.service';

const withMembers = {
  include: { members: { select: { userId: true } } },
} satisfies Prisma.ChatDefaultArgs;

export type ChatWithMembers = Prisma.ChatGetPayload<typeof withMembers>;

@Injectable()
export class ChatRepository {
  constructor(private readonly prisma: PrismaService) {}

  findByDirectKey(directKey: string): Promise<ChatWithMembers | null> {
    return this.prisma.chat.findUnique({
      where: { directKey },
      ...withMembers,
    });
  }

  createDirect(directKey: string, userIds: string[]): Promise<ChatWithMembers> {
    return this.prisma.chat.create({
      data: {
        directKey,
        members: { create: userIds.map((userId) => ({ userId })) },
      },
      ...withMembers,
    });
  }

  findByUserId(userId: string): Promise<ChatWithMembers[]> {
    return this.prisma.chat.findMany({
      where: { members: { some: { userId } } },
      orderBy: { createdAt: 'desc' },
      ...withMembers,
    });
  }

  findById(chatId: string): Promise<ChatWithMembers | null> {
    return this.prisma.chat.findUnique({
      where: { id: chatId },
      ...withMembers,
    });
  }

  async isMember(chatId: string, userId: string): Promise<boolean> {
    return (
      (await this.prisma.chatMember.count({ where: { chatId, userId } })) > 0
    );
  }
}
