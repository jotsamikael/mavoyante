import { ApiProperty } from '@nestjs/swagger';
import { IsEnum, IsOptional, IsString } from 'class-validator';

export class SendTestMessageDto {

  @ApiProperty({ example: 'This is a test message', required: false })
  @IsOptional()
  @IsString()
  content?: string;
}
