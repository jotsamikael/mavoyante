import { ApiProperty } from '@nestjs/swagger';
import { UserRoleResponseDto } from 'src/role/dto/role-response.dto';
import { PsychicProfileResponseDto } from './psychicProfileResponse.dto';

export class PaginatedPyschicResponseDto{
  @ApiProperty({ type: [PsychicProfileResponseDto] })
  data: PsychicProfileResponseDto[];

  @ApiProperty({ example: 100 })
  total: number;

  @ApiProperty({ example: 1 })
  page: number;

  @ApiProperty({ example: 10 })
  limit: number;

  @ApiProperty({ example: 10 })
  totalPages: number;
}