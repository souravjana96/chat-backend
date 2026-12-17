import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  Message,
  MessageRepository,
} from '@/chat/repositories/message.repository';
import { ChatService } from '@/chat/services/chat.service';

export interface MessageResponse {
  messageId: string;
  chatId: string;
  senderId: string;
  text: string;
  createdAt: string;
  editedAt: string | null;
  deleted: boolean;
  readBy: Record<string, string>;
}

export interface LastSeenResponse {
  chatId: string;
  userId: string;
  messageId: string;
  updatedAt: string;
}

@Injectable()
export class MessageService {
  constructor(
    private readonly messageRepository: MessageRepository,
    private readonly chatService: ChatService,
  ) {}

  async send(
    chatId: string,
    senderId: string,
    text: string,
  ): Promise<MessageResponse> {
    await this.chatService.assertMember(chatId, senderId);
    return this.toResponse(
      await this.messageRepository.create(chatId, senderId, text),
    );
  }

  async list(chatId: string, limit: number): Promise<MessageResponse[]> {
    await this.chatService.assertChatExists(chatId);
    const messages = await this.messageRepository.findLatest(chatId, limit);
    return messages.map((m) => this.toResponse(m));
  }

  async markRead(
    chatId: string,
    messageId: string,
    userId: string,
  ): Promise<MessageResponse> {
    await this.chatService.assertMember(chatId, userId);
    const message = await this.getOrThrow(chatId, messageId);

    if (message.senderId !== userId) {
      await this.messageRepository.markRead(chatId, messageId, userId);
    }
    return this.toResponse(await this.getOrThrow(chatId, messageId));
  }

  async updateLastSeen(
    chatId: string,
    userId: string,
    messageId: string,
  ): Promise<LastSeenResponse> {
    await this.chatService.assertMember(chatId, userId);
    const message = await this.getOrThrow(chatId, messageId);
    const lastSeen = await this.messageRepository.setLastSeen(
      chatId,
      userId,
      message,
    );
    return {
      chatId,
      userId,
      messageId: lastSeen.messageId,
      updatedAt: lastSeen.updatedAt.toDate().toISOString(),
    };
  }

  async edit(
    chatId: string,
    messageId: string,
    senderId: string,
    text: string,
  ): Promise<MessageResponse> {
    const message = await this.getOwnMessage(chatId, messageId, senderId);
    if (message.deleted) {
      throw new BadRequestException('Cannot edit a deleted message');
    }
    await this.messageRepository.updateText(chatId, messageId, text);
    return this.toResponse(await this.getOrThrow(chatId, messageId));
  }

  async delete(
    chatId: string,
    messageId: string,
    senderId: string,
  ): Promise<MessageResponse> {
    const message = await this.getOwnMessage(chatId, messageId, senderId);
    if (!message.deleted) {
      await this.messageRepository.softDelete(chatId, messageId);
    }
    return this.toResponse(await this.getOrThrow(chatId, messageId));
  }

  private async getOwnMessage(
    chatId: string,
    messageId: string,
    senderId: string,
  ): Promise<Message> {
    await this.chatService.assertMember(chatId, senderId);
    const message = await this.getOrThrow(chatId, messageId);
    if (message.senderId !== senderId) {
      throw new ForbiddenException('Only the sender can modify this message');
    }
    return message;
  }

  private async getOrThrow(
    chatId: string,
    messageId: string,
  ): Promise<Message> {
    const message = await this.messageRepository.findById(chatId, messageId);
    if (!message) throw new NotFoundException('Message not found');
    return message;
  }

  private toResponse(message: Message): MessageResponse {
    return {
      messageId: message.id,
      chatId: message.chatId,
      senderId: message.senderId,
      text: message.text,
      createdAt: message.createdAt.toDate().toISOString(),
      editedAt: message.editedAt?.toDate().toISOString() ?? null,
      deleted: message.deleted,
      readBy: Object.fromEntries(
        Object.entries(message.readBy ?? {}).map(([userId, at]) => [
          userId,
          at.toDate().toISOString(),
        ]),
      ),
    };
  }
}
