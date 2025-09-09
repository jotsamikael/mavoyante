// backend/src/psychic-profile/psychic-profile.controller.ts
import { 
  Controller, 
  Get, 
  Post, 
  Body, 
  Patch, 
  Param, 
  Delete, 
  UseGuards, 
  ParseIntPipe,
  Query,
  UploadedFile,
  UseInterceptors,
  Request,
  Put,
 
  
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiQuery, ApiConsumes, ApiParam, ApiBody } from '@nestjs/swagger';
import { PsychicProfileService } from './psychic-profile.service';
import { CreatePsychicProfileDto } from './dto/create-psychic-profile.dto';
import { UpdatePsychicProfileDto } from './dto/update-psychic-profile.dto';
import { JwtAuthGuard } from 'src/auth/guards/jwt-auth.guard';
import { RolesGuard } from 'src/auth/guards/roles-guard';
import { Roles } from 'src/auth/decorators/role.decorators';
import { CurrentUser } from 'src/auth/decorators/current-user.decorattor';
import { UserEntity, UserRole } from 'src/user/user.entity';
import { PsychicStatus } from './entities/psychic-profile.entity';
import { PsychicProfileResponseDto } from './dto/psychicProfileResponse.dto';
import { PaginatedPyschicResponseDto } from './dto/PaginatedPyschicResponse.dto';
import { FindPsychicsQueryDto } from './dto/FindPsychicQuery.dto';
import { FileInterceptor } from '@nestjs/platform-express';
import { AddSpecialtyDto } from './dto/add-specialty.dto';

@ApiTags('psychic-profiles')
@Controller('psychic-profiles')
export class PsychicProfileController {
  constructor(private readonly psychicProfileService: PsychicProfileService) {}

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @ApiBearerAuth('JWT-auth')
  @Roles(UserRole.ADMIN)
  @UseInterceptors(FileInterceptor('avatar'))
  @ApiOperation({ summary: 'Create a new psychic profile (Admin only)' })
  @ApiConsumes('multipart/form-data')
  @ApiResponse({ status: 201, description: 'Psychic profile created successfully' })
  async create(
    @CurrentUser() user: any,
    @Body() createPsychicProfileDto: CreatePsychicProfileDto,
    @UploadedFile() avatarFile?: Express.Multer.File
  ) {
    console.log("user", user);
    return await this.psychicProfileService.create(
      createPsychicProfileDto, 
      user, 
      avatarFile
    );
  }

 
  // single get endpoint for psychic profile with flexible filters
  @Get('')
  @ApiOperation({
    summary: 'Get all psychics',
    description: 'Retrieve all psychics accounts.'
  })
  @ApiResponse({
    status: 200,
    description: 'Psychics fetched successfully',
    type: [PaginatedPyschicResponseDto] // Array of users
  })
  @ApiResponse({ status: 400, description: 'Bad request' })
  getAll(@Query() query: FindPsychicsQueryDto,@CurrentUser() user: any) {
    return this.psychicProfileService.getAll(query);
  }



  

  @Patch(':id')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ 
    summary: 'Update psychic profile',
    description: 'Admin-only endpoint to update psychic profile information'
  })
  @ApiResponse({ 
    status: 200, 
    description: 'Psychic profile updated successfully', 
    type: PsychicProfileResponseDto 
  })
  @ApiResponse({ status: 400, description: 'Bad request - validation failed' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden - Admin access required' })
  @ApiResponse({ status: 404, description: 'Psychic profile not found' })
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() updatePsychicProfileDto: UpdatePsychicProfileDto,
    @CurrentUser() adminUser: UserEntity,
  ): Promise<PsychicProfileResponseDto> {
    return this.psychicProfileService.update(id, updatePsychicProfileDto, adminUser);
  }

  @Patch(':id/status')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ 
    summary: 'Update psychic status',
    description: 'Admin-only endpoint to update psychic status (active/inactive/suspended)'
  })
  @ApiResponse({ 
    status: 200, 
    description: 'Psychic status updated successfully', 
    type: PsychicProfileResponseDto 
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden - Admin access required' })
  @ApiResponse({ status: 404, description: 'Psychic profile not found' })
  updateStatus(
    @Param('id', ParseIntPipe) id: number,
    @Body('status') status: PsychicStatus,
    @CurrentUser() adminUser: UserEntity,
  ): Promise<PsychicProfileResponseDto> {
    return this.psychicProfileService.updateStatus(id, status, adminUser);
  }

  

  @Delete(':id/specialties/:specialtyId')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.PSYCHIC)
  @ApiOperation({ summary: 'Remove specialty from psychic profile' })
  async removeSpecialty(
    @Param('id', ParseIntPipe) id: number,
    @Param('specialtyId', ParseIntPipe) specialtyId: number,
    @CurrentUser() user: UserEntity
  ) {
    await this.psychicProfileService.removeSpecialtyFromPsychic(id, specialtyId);
    return { message: 'Specialty removed successfully' };
  }
  
 

  @Post(':id/specialties')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.PSYCHIC)
  @ApiOperation({ summary: 'Add specialty to psychic profile' })
  @ApiParam({ name: 'id', description: 'Psychic profile ID' })
  @ApiBody({ type: AddSpecialtyDto })
  async addSpecialty(
    @Param('id', ParseIntPipe) id: number,
    @Body() addSpecialtyDto: AddSpecialtyDto,
    @CurrentUser() user: UserEntity
  ) {
    await this.psychicProfileService.addSpecialtyToPsychic(id, addSpecialtyDto);
    return { message: 'Specialty added successfully' };
  }

  @Get(':id/specialties')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.PSYCHIC)
  @ApiOperation({ summary: 'Get all specialties for a psychic' })
  async getPsychicSpecialties(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: UserEntity
  ) {
    return this.psychicProfileService.getPsychicSpecialties(id);
  }


  @Delete(':id')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ 
    summary: 'Delete psychic profile',
    description: 'Admin-only endpoint to soft delete a psychic profile and deactivate the user account'
  })
  @ApiResponse({ status: 200, description: 'Psychic profile deleted successfully' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden - Admin access required' })
  @ApiResponse({ status: 404, description: 'Psychic profile not found' })
  remove(@Param('id', ParseIntPipe) id: number): Promise<void> {
    return this.psychicProfileService.remove(id);
  }
}


