// backend/src/specialty/specialty.controller.ts
import { 
  Controller, 
  Get, 
  Post, 
  Body, 
  Patch, 
  Param, 
  Delete, 
  UseGuards, 
  ParseIntPipe 
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';

import { SpecialtyResponseDto } from './dto/specialty-response.dto';
import { JwtAuthGuard } from 'src/auth/guards/jwt-auth.guard';
import { RolesGuard } from 'src/auth/guards/roles-guard';
import { Roles } from 'src/auth/decorators/role.decorators';
import { UserRole } from 'src/user/user.entity';
import { CreateSpecialtyDto } from './dto/create-speciality.dto';
import { UpdateSpecialtyDto } from './dto/update-speciality.dto';
import { SpecialityService } from './speciality.service';

@ApiTags('specialties')
@Controller('specialties')
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiBearerAuth('JWT-auth')
export class SpecialityController {
  constructor(private readonly specialtyService: SpecialityService) {}

  @Post()
  @Roles(UserRole.ADMIN)
  @ApiOperation({ 
    summary: 'Create a new specialty',
    description: 'Admin-only endpoint to create a new psychic specialty'
  })
  @ApiResponse({ 
    status: 201, 
    description: 'Specialty created successfully', 
    type: SpecialtyResponseDto 
  })
  create(@Body() createSpecialtyDto: CreateSpecialtyDto): Promise<SpecialtyResponseDto> {
    return this.specialtyService.create(createSpecialtyDto);
  }

  @Get()
  @ApiOperation({ 
    summary: 'Get all active specialties',
    description: 'Get all active psychic specialties available on the platform'
  })
  @ApiResponse({ 
    status: 200, 
    description: 'Specialties retrieved successfully', 
    type: [SpecialtyResponseDto] 
  })
  findAll(): Promise<SpecialtyResponseDto[]> {
    return this.specialtyService.findAll();
  }

  @Get(':id')
  @ApiOperation({ 
    summary: 'Get specialty by ID',
    description: 'Get a specific specialty by its ID'
  })
  @ApiResponse({ 
    status: 200, 
    description: 'Specialty retrieved successfully', 
    type: SpecialtyResponseDto 
  })
  findOne(@Param('id', ParseIntPipe) id: number): Promise<SpecialtyResponseDto> {
    return this.specialtyService.findOne(id);
  }

  @Get('slug/:slug')
  @ApiOperation({ 
    summary: 'Get specialty by slug',
    description: 'Get a specific specialty by its slug'
  })
  @ApiResponse({ 
    status: 200, 
    description: 'Specialty retrieved successfully', 
    type: SpecialtyResponseDto 
  })
  findBySlug(@Param('slug') slug: string): Promise<SpecialtyResponseDto> {
    return this.specialtyService.findBySlug(slug);
  }

  @Patch(':id')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ 
    summary: 'Update specialty',
    description: 'Admin-only endpoint to update specialty information'
  })
  @ApiResponse({ 
    status: 200, 
    description: 'Specialty updated successfully', 
    type: SpecialtyResponseDto 
  })
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateSpecialtyDto: UpdateSpecialtyDto,
  ): Promise<SpecialtyResponseDto> {
    return this.specialtyService.update(id, updateSpecialtyDto);
  }

  @Delete(':id')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ 
    summary: 'Delete specialty',
    description: 'Admin-only endpoint to delete a specialty'
  })
  @ApiResponse({ 
    status: 200, 
    description: 'Specialty deleted successfully' 
  })
  remove(@Param('id', ParseIntPipe) id: number): Promise<void> {
    return this.specialtyService.remove(id);
  }
}