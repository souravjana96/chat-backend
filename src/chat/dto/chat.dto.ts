import { Type } from 'class-transformer';
import {
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

export class CreateUserDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  name: string;
}

export class CreateChatDto {
  @IsUUID()
  userAId: string;

  @IsUUID()
  userBId: string;
}

export class SendMessageDto {
  @IsUUID()
  senderId: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(4000)
  text: string;
}

export class GetMessagesQueryDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit: number = 50;
}

export class MarkReadDto {
  @IsUUID()
  userId: string;
}

export class LastSeenDto {
  @IsUUID()
  userId: string;

  @IsString()
  @IsNotEmpty()
  messageId: string;
}

export class EditMessageDto {
  @IsUUID()
  senderId: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(4000)
  text: string;
}

export class DeleteMessageDto {
  @IsUUID()
  senderId: string;
}
