import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
} from '@nestjs/common';
import { User } from '@prisma/client';
import { CreateUserDto } from '@/chat/dto/chat.dto';
import { ChatResponse } from '@/chat/services/chat.service';
import { UserService } from '@/chat/services/user.service';

@Controller('user')
export class UserController {
  constructor(private readonly userService: UserService) {}

  // POST /user/create - Create a new user
  @Post('create')
  create(@Body() body: CreateUserDto): Promise<User> {
    return this.userService.create(body.name);
  }

  // GET /user - Get all users
  @Get()
  findAll(): Promise<User[]> {
    return this.userService.findAll();
  }

  // GET /user/:userId/chats - List all chats the user is a member of
  @Get(':userId/chats')
  listChats(
    @Param('userId', ParseUUIDPipe) userId: string,
  ): Promise<ChatResponse[]> {
    return this.userService.listChats(userId);
  }
}
