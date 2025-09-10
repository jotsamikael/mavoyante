import { ApiProperty } from '@nestjs/swagger';
import { IsInt, IsOptional, IsString, Min } from 'class-validator';

export class CreateTestConsultationDto {
  @ApiProperty({ example: 1 })
  @IsInt() @Min(1)
  userId: number;

  @ApiProperty({ example: 3 })
  @IsInt() @Min(1)
  psychicId: number;

  @ApiProperty({ example: 'Hello! This is a test consultation message.', required: false })
  @IsOptional() @IsString()
  testMessage?: string;
}
