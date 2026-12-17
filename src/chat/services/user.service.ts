import { Injectable, NotFoundException } from '@nestjs/common';
import { User } from '@prisma/client';
import { ChatRepository } from '../repositories/chat.repository';
import { UserRepository } from '../repositories/user.repository';
import { ChatResponse, toChatResponse } from './chat.service';

@Injectable()
export class UserService {
  constructor(
    private readonly userRepository: UserRepository,
    private readonly chatRepository: ChatRepository,
  ) {}

  create(name: string): Promise<User> {
    return this.userRepository.create(name);
  }

  findAll(): Promise<User[]> {
    return this.userRepository.findAll();
  }

  async listChats(userId: string): Promise<ChatResponse[]> {
    if (!(await this.userRepository.findById(userId))) {
      throw new NotFoundException('User not found');
    }
    const chats = await this.chatRepository.findByUserId(userId);
    return chats.map(toChatResponse);
  }
}
