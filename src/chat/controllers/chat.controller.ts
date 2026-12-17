import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import {
  CreateChatDto,
  DeleteMessageDto,
  EditMessageDto,
  GetMessagesQueryDto,
  LastSeenDto,
  MarkReadDto,
  SendMessageDto,
} from '@/chat/dto/chat.dto';
import { ChatService, CreateChatResponse } from '@/chat/services/chat.service';
import {
  LastSeenResponse,
  MessageResponse,
  MessageService,
} from '@/chat/services/message.service';

@Controller('chat')
export class ChatController {
  constructor(
    private readonly chatService: ChatService,
    private readonly messageService: MessageService,
  ) {}

  // POST /chat/create - Create a 1:1 chat between two users, or return the existing one
  @Post('create')
  create(@Body() body: CreateChatDto): Promise<CreateChatResponse> {
    return this.chatService.createOrGet(body.userAId, body.userBId);
  }

  // POST /chat/:chatId/message/send - Send a message in a chat
  @Post(':chatId/message/send')
  sendMessage(
    @Param('chatId', ParseUUIDPipe) chatId: string,
    @Body() body: SendMessageDto,
  ): Promise<MessageResponse> {
    return this.messageService.send(chatId, body.senderId, body.text);
  }

  // GET /chat/:chatId/messages - Get the latest messages of a chat, ordered by time
  @Get(':chatId/messages')
  getMessages(
    @Param('chatId', ParseUUIDPipe) chatId: string,
    @Query() query: GetMessagesQueryDto,
  ): Promise<MessageResponse[]> {
    return this.messageService.list(chatId, query.limit);
  }

  // POST /chat/:chatId/message/:messageId/read - Mark a message as read by a user
  @Post(':chatId/message/:messageId/read')
  @HttpCode(200)
  markRead(
    @Param('chatId', ParseUUIDPipe) chatId: string,
    @Param('messageId') messageId: string,
    @Body() body: MarkReadDto,
  ): Promise<MessageResponse> {
    return this.messageService.markRead(chatId, messageId, body.userId);
  }

  // POST /chat/:chatId/lastseen - Update the last message a user has seen in a chat
  @Post(':chatId/lastseen')
  @HttpCode(200)
  updateLastSeen(
    @Param('chatId', ParseUUIDPipe) chatId: string,
    @Body() body: LastSeenDto,
  ): Promise<LastSeenResponse> {
    return this.messageService.updateLastSeen(
      chatId,
      body.userId,
      body.messageId,
    );
  }

  // PATCH /chat/:chatId/message/:messageId - Edit a message (sender only)
  @Patch(':chatId/message/:messageId')
  editMessage(
    @Param('chatId', ParseUUIDPipe) chatId: string,
    @Param('messageId') messageId: string,
    @Body() body: EditMessageDto,
  ): Promise<MessageResponse> {
    return this.messageService.edit(
      chatId,
      messageId,
      body.senderId,
      body.text,
    );
  }

  // DELETE /chat/:chatId/message/:messageId - Delete a message (sender only)
  @Delete(':chatId/message/:messageId')
  deleteMessage(
    @Param('chatId', ParseUUIDPipe) chatId: string,
    @Param('messageId') messageId: string,
    @Body() body: DeleteMessageDto,
  ): Promise<MessageResponse> {
    return this.messageService.delete(chatId, messageId, body.senderId);
  }
}
