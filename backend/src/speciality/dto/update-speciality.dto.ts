// backend/src/specialty/dto/update-specialty.dto.ts
import { PartialType } from '@nestjs/swagger';
import { CreateSpecialtyDto } from './create-speciality.dto';

export class UpdateSpecialtyDto extends PartialType(CreateSpecialtyDto) {}