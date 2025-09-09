import { ApiProperty } from "@nestjs/swagger";
import { IsNumber, IsOptional, IsString, Max, MaxLength, IsEnum } from "class-validator";
import { Transform } from "class-transformer";
import { PaginationQueryDto } from "src/common/dto/pagination-query.dto";
import { PsychicStatus } from "../entities/psychic-profile.entity";

export class FindPsychicsQueryDto extends PaginationQueryDto {

    @ApiProperty({
        description: 'Name of the psychic',
        example: 'John Doe',
        required: false
    })
    @IsOptional()
    @IsString({message:'Name must be a string'})
    @MaxLength(100,{message:'Name must be an integer'})
    name?:string;

    @ApiProperty({
        description: 'Status of the psychic',
        example: PsychicStatus.ACTIVE,
        enum: PsychicStatus,
        required: false
    })
    @IsOptional()
    @IsEnum(PsychicStatus, { message: 'Status must be a valid psychic status' })
    status?: PsychicStatus;

    @ApiProperty({
        description: 'Language of the psychic',
        example: 'en',
        required: false
    })
    @IsOptional()
    @IsString({message:'Language must be a string'})
    @MaxLength(100,{message:'Language must be an integer'})
    language?:string;

    @ApiProperty({
        description: 'Display name of the psychic',
        example: 'John Doe',
        required: false
    })
    @IsOptional()
    @IsString({message:'Display name must be a string'})
    @MaxLength(100,{message:'Display name must be an integer'})
    displayName?:string;

    @ApiProperty({
        description: 'Bio of the psychic',
        example: 'John Doe',
        required: false
    })
    @IsOptional()
    @IsString({message:'Bio must be a string'})
    @MaxLength(100,{message:'Bio must be an integer'})
    bio?:string;

    @ApiProperty({
        description: 'Specialty ID to filter psychics by their specialization',
        example: 1,
        required: false
    })
    @IsOptional()
    @Transform(({ value }) => value ? parseInt(value, 10) : undefined)
    @IsNumber({}, { message: 'Specialization must be a number' })
    specialization?: number;

    @ApiProperty({
        description: 'Sort order (field:direction)',
        example: 'createdAt:desc',
        enum: ['createdAt:asc', 'createdAt:desc', 'deliveryDate:asc', 'deliveryDate:desc', 'pricePerKg:asc', 'pricePerKg:desc'],
        required: false
      })
      @IsOptional()
      @IsString()
      orderBy?: string;
}