import { 
  Injectable, 
  NotFoundException, 
  ConflictException, 
  Inject, 
  Logger,
  BadRequestException
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { PsychicProfileEntity, PsychicStatus } from './entities/psychic-profile.entity';
import { UserEntity } from 'src/user/user.entity';
import { UserService } from 'src/user/user.service';
import { CreatePsychicProfileDto } from './dto/create-psychic-profile.dto';
import { UpdatePsychicProfileDto } from './dto/update-psychic-profile.dto';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { Cache } from 'cache-manager';
import { PsychicProfileResponseDto } from './dto/psychicProfileResponse.dto';
import { FindPsychicsQueryDto } from './dto/FindPsychicQuery.dto';

import { FilePurpose } from 'src/uploaded-file/uploaded-file-purpose.enum';
import { FileUploadService } from 'src/file-upload/file-upload.service';
import { PaginatedResponse } from 'src/common/interfaces/paginated-reponse.interfaces';
import { AddSpecialtyDto } from './dto/add-specialty.dto';
import { PsychicSpecialtyEntity } from './entities/psychic-specialty.entity';
import { WalletService } from 'src/wallet/wallet.service';

@Injectable()
export class PsychicProfileService {

  private pyschicListCacheKeys: Set<string> = new Set();

  constructor(
    @InjectRepository(PsychicProfileEntity)
    private psychicProfileRepository: Repository<PsychicProfileEntity>,
    private userService: UserService,
    private fileUploadService: FileUploadService,
    private walletService: WalletService, // Add this
    @Inject(CACHE_MANAGER) private cacheManager: Cache,
  ) {}

  /**
   * Create a new psychic profile (Admin only)
   * This creates both the user account and the psychic profile
   */
  async create(createPsychicProfileDto: CreatePsychicProfileDto, 
    adminUser: UserEntity,
     avatarFile?: Express.Multer.File
  ): Promise<PsychicProfileResponseDto> {
    // Check if user already exists
    const existingUser = await this.userService.findByField('email', createPsychicProfileDto.email);
    if (existingUser) {
      throw new ConflictException('User with this email already exists');
    }

    // Check if phone already exists
    const existingPhone = await this.userService.findByField('phone', createPsychicProfileDto.phone);
    if (existingPhone) {
      throw new ConflictException('User with this phone number already exists');
    }

    // Create user account first
    const user = await this.userService.createPsychicUser(createPsychicProfileDto);

    let avatarUrl: string | null = null;
    let uploadedFileId: number | null = null;
    // Handle avatar upload if provided
    if (avatarFile) {
      try {
        // Upload to Cloudinary
        const uploadResult = await this.fileUploadService.uploadFile(
          avatarFile, 
          FilePurpose.PSYCHIC_AVATAR,
          user
        );

        avatarUrl = uploadResult.fileUrl;
        uploadedFileId = uploadResult.id;
      } catch (error) {
        Logger.error('Error uploading avatar file:', error);
        throw new BadRequestException('Error uploading avatar file');
      }
    }

    // Create psychic profile
    const savedPsychic = await this.psychicProfileRepository.save({
      userId: user.id,
      createdBy: adminUser.id,
      displayName: createPsychicProfileDto.displayName,
      bio: createPsychicProfileDto.bio,
      coinsPerMessage: createPsychicProfileDto.coinsPerMessage,
      commissionPercentage: createPsychicProfileDto.commissionPercentage || 70.00,
      languages: createPsychicProfileDto.languages || ['fr'],
      status: PsychicStatus.ACTIVE,
      adminNotes: createPsychicProfileDto.adminNotes,
      avatarUrl: avatarUrl,
      avatarFileId: uploadedFileId,
      lastAdminReviewDate: new Date(),
    } as Partial<PsychicProfileEntity>);
    
    // Create wallet for the psychic with 0 balance
    await this.walletService.createWallet({
      userId: user.id,
      initialBalance: 0,
      adminNotes: `Wallet created for psychic: ${createPsychicProfileDto.displayName}`
    }, adminUser);

    // Load the saved psychic with relations for mapping
    const psychicWithRelations = await this.psychicProfileRepository.findOne({
      where: { id: savedPsychic.id },
      relations: ['user']
    });

    if (!psychicWithRelations) {
      throw new NotFoundException('Psychic profile not found after creation');
    }
    
    // Clear cache
    await this.clearPsychicCache();

    return this.mapToResponseDto(psychicWithRelations);
  }

  /**
   * Get all psychic profiles (Admin and Psychic access)
   */
  async getAll(query: FindPsychicsQueryDto) {
     
  const cacheKey = this.generatePsychicListCacheKey(query);
  this.pyschicListCacheKeys.add(cacheKey);

  // Check cache first
  const cachedData = await this.cacheManager.get<PaginatedResponse<PsychicProfileEntity>>(cacheKey);
  if (cachedData) {
      console.log(`Cache Hit---------> Returning psychics list from Cache ${cacheKey}`);
      return cachedData;
  }

  console.log(`Cache Miss---------> Returning psychics list from database`);

  const { page = 1, limit = 10, ...otherFilters } = query;

  const skip = (page - 1) * limit;
  
  // First, let's check if there are any psychics at all
  const totalPsychicsInDB = await this.psychicProfileRepository.count();
  
    const queryBuilder = this.psychicProfileRepository
      .createQueryBuilder('psychic')
      .leftJoinAndSelect('psychic.user', 'user')
      .leftJoinAndSelect('psychic.psychicSpecialties', 'psychicSpecialty')
      .leftJoinAndSelect('psychicSpecialty.specialty', 'specialty');

    // Apply existing filters
    if (otherFilters.name) {
      queryBuilder.andWhere('LOWER(psychic.displayName) LIKE LOWER(:name)', { name: `%${otherFilters.name}%` });
    }
    if (otherFilters.status) {
      queryBuilder.andWhere('psychic.status = :status', { status: otherFilters.status });
    }
    if (otherFilters.language) {
      const languages = otherFilters.language.split(',').map(lang => lang.trim());
      const languageConditions = languages.map((_, index) => `psychic.languages LIKE :language${index}`);
      queryBuilder.andWhere(`(${languageConditions.join(' OR ')})`);
      
      languages.forEach((lang, index) => {
        queryBuilder.setParameter(`language${index}`, `%${lang}%`);
      });
    }
    if (otherFilters.displayName) {
      queryBuilder.andWhere('psychic.displayName LIKE :displayName', { displayName: `%${otherFilters.displayName}%` });
    }
    if (otherFilters.bio) {
      queryBuilder.andWhere('psychic.bio LIKE :bio', { bio: `%${otherFilters.bio}%` });
    }
    if (otherFilters.specialization) {
      queryBuilder.andWhere('specialty.id = :specialization', { specialization: otherFilters.specialization });
    }
   
    // Apply sorting
    let sortField = 'createdAt';
    let sortDirection = 'desc';
    const validSortFields = ['createdAt'];
    const validSortDirections = ['asc', 'desc'];

    if (validSortFields.includes(sortField) && validSortDirections.includes(sortDirection)) {
      queryBuilder.orderBy(`psychic.${sortField}`, sortDirection.toUpperCase() as 'ASC' | 'DESC');
    } else {
      queryBuilder.orderBy('psychic.createdAt', 'DESC'); // default
    }

    // Get total count
    const totalItems = await queryBuilder.getCount();
    console.log('🔍 Total items found:', totalItems);

    // Apply pagination
    queryBuilder.skip(skip).take(limit);

    // Execute query
    const psychics = await queryBuilder.getMany();
    console.log(' Psychics retrieved:', psychics.length);
 
   // Map to response DTOs
    const psychicResponses = await Promise.all(
      psychics.map(psychic => this.mapToResponseDto(psychic))
    );
    const totalPages = Math.ceil(totalItems / limit);
    const hasNextPage = page < totalPages;
    const hasPreviousPage = page > 1;

    // Cache the data
    await this.cacheManager.set(cacheKey, {
      data: psychicResponses,
      meta: {
        currentPage: page,
        itemsPerPage: limit,
        totalItems,
        totalPages,
        hasNextPage,
        hasPreviousPage
      }
    }, 300000);

    return {
      data: psychicResponses,
      meta: {
        currentPage: page,
        itemsPerPage: limit,
        totalItems,
        totalPages,
        hasNextPage,
        hasPreviousPage
      }
    };
  }
  






  /**
   * Get psychic profile by ID
   */
  async findOne(id: number): Promise<PsychicProfileResponseDto> {
    const psychic = await this.psychicProfileRepository.findOne({
      where: { id },
      relations: ['user', 'createdByAdmin'],
    });

    if (!psychic) {
      throw new NotFoundException(`Psychic profile with ID ${id} not found`);
    }

    return this.mapToResponseDto(psychic);
  }

  /**
   * Get psychic profile by user ID
   */
  async findByUserId(userId: number): Promise<PsychicProfileResponseDto> {
    const psychic = await this.psychicProfileRepository.findOne({
      where: { userId },
      relations: ['user', 'createdByAdmin'],
    });

    if (!psychic) {
      throw new NotFoundException(`Psychic profile for user ID ${userId} not found`);
    }

    return this.mapToResponseDto(psychic);
  }

  /**
   * Update psychic profile (Admin only)
   */
  async update(id: number, updatePsychicProfileDto: UpdatePsychicProfileDto, adminUser: UserEntity): Promise<PsychicProfileResponseDto> {
    const psychic = await this.psychicProfileRepository.findOne({
      where: { id },
      relations: ['user', 'createdByAdmin'],
    });

    if (!psychic) {
      throw new NotFoundException(`Psychic profile with ID ${id} not found`);
    }

    // Update psychic profile fields
    Object.assign(psychic, updatePsychicProfileDto);
    psychic.updatedBy = adminUser.id;
    psychic.lastAdminReviewDate = new Date();

    const updatedPsychic = await this.psychicProfileRepository.save(psychic);
    
    // Clear cache
    await this.clearPsychicCache();

    return this.mapToResponseDto(updatedPsychic);
  }

  /**
   * Update psychic status (Admin only)
   */
  async updateStatus(id: number, status: PsychicStatus, adminUser: UserEntity): Promise<PsychicProfileResponseDto> {
    const psychic = await this.psychicProfileRepository.findOne({
      where: { id },
      relations: ['user', 'createdByAdmin'],
    });

    if (!psychic) {
      throw new NotFoundException(`Psychic profile with ID ${id} not found`);
    }

    psychic.status = status;
    psychic.updatedBy = adminUser.id;
    psychic.lastAdminReviewDate = new Date();

    const updatedPsychic = await this.psychicProfileRepository.save(psychic);
    
    // Clear cache
    await this.clearPsychicCache();

    return this.mapToResponseDto(updatedPsychic);
  }

  /**
   * Soft delete psychic profile (Admin only)
   */
  async remove(id: number): Promise<void> {
    const psychic = await this.psychicProfileRepository.findOne({ where: { id } });
    
    if (!psychic) {
      throw new NotFoundException(`Psychic profile with ID ${id} not found`);
    }

    await this.psychicProfileRepository.softDelete(id);
    
    // Also deactivate the user account
    await this.userService.toggleStaffActivation(psychic.userId, true, { id: 1 } as UserEntity);
    
    // Clear cache
    await this.clearPsychicCache();
  }

  /**
   * Get psychics by status
   */
  async findByStatus(status: PsychicStatus): Promise<PsychicProfileResponseDto[]> {
    const psychics = await this.psychicProfileRepository.find({
      where: { status },
      relations: ['user', 'createdByAdmin'],
      order: { createdAt: 'DESC' },
    });

    return psychics.map(psychic => this.mapToResponseDto(psychic));
  }

  /**
   * Get active psychics (for public API)
   */
  async findActivePsychics(): Promise<PsychicProfileResponseDto[]> {
    const cacheKey = 'psychics_active';
    const cached = await this.cacheManager.get<PsychicProfileResponseDto[]>(cacheKey);
    
    if (cached) {
      return cached;
    }

    const psychics = await this.psychicProfileRepository.find({
      where: { 
        status: PsychicStatus.ACTIVE,
      },
      relations: ['user'],
      order: { trustScore: 'DESC', likesCount: 'DESC' },
    });

    const result = psychics.map(psychic => this.mapToResponseDto(psychic));
    
    // Cache for 10 minutes
    await this.cacheManager.set(cacheKey, result, 600000);
    
    return result;
  }

   // Check if user already exists
  async findById(psychicId: number): Promise<PsychicProfileEntity | null> {
    const psychic = await this.psychicProfileRepository.findOne({
      where: { id: psychicId },
      relations: ['user', 'psychicSpecialties', 'psychicSpecialties.specialty'],
    });
    return psychic;
  }
 


  /**
   * Map entity to response DTO
   */
  private mapToResponseDto(psychic: PsychicProfileEntity): PsychicProfileResponseDto {
    return {
      id: psychic.id,
      userId: psychic.userId,
      createdBy: psychic.createdBy!,
      status: psychic.status,
      displayName: psychic.displayName,
      bio: psychic.bio,
      avatarUrl: psychic.avatarUrl,
      languages: psychic.languages,
      coinsPerMessage: psychic.coinsPerMessage,
      commissionPercentage: psychic.commissionPercentage,
      likesCount: psychic.likesCount,
      trustScore: psychic.trustScore,
      currentConsultationId: psychic.currentConsultationId,
      adminNotes: psychic.adminNotes,
      lastAdminReviewDate: psychic.lastAdminReviewDate,
      user: {
        id: psychic.user.id,
        firstName: psychic.user.firstName,
        lastName: psychic.user.lastName,
        email: psychic.user.email,
        phone: psychic.user.phone,
        profilePictureUrl: psychic.user.profilePictureUrl,
      },
      createdByAdmin: {
        id: psychic.createdBy!,
      },
      psychicSpecialties: psychic.psychicSpecialties?.map(ps => ({
        id: ps.id,
        psychicProfileId: ps.psychicProfileId,
        specialtyId: ps.specialtyId,
        experienceLevel: ps.experienceLevel,
        notes: ps.notes,
        isActive: ps.isActive,
        specialty: {
          id: ps.specialty.id,
          slug: ps.specialty.slug,
          name: ps.specialty.name,
          description: ps.specialty.description,
          icon: ps.specialty.icon,
          isActive: ps.specialty.isActive,
          psychicCount: ps.specialty.psychicCount,
          metadata: ps.specialty.metadata,
          createdAt: ps.specialty.createdAt,
          updatedAt: ps.specialty.updatedAt,
        },
        createdAt: ps.createdAt,
        updatedAt: ps.updatedAt,
      })) || [],
      createdAt: psychic.createdAt,
      updatedAt: psychic.updatedAt,
    };
  }


  private generatePsychicListCacheKey(query: FindPsychicsQueryDto): string {
    const { page = 1, limit = 10, ...otherFilters } = query;
    return `psychics_list_page${page}_limit${limit}_name${otherFilters.name || 'all'}_status${otherFilters.status || 'all'}_language${otherFilters.language || 'all'}_displayName${otherFilters.displayName || 'all'}_bio${otherFilters.bio || 'all'}_specialization${otherFilters.specialization || 'all'}_orderBy${otherFilters.orderBy || 'createdAt:desc'}`;
  }

  /**
   * Clear psychic-related cache
   */
  private async clearPsychicCache(): Promise<void> {
    const cacheKeys = ['psychics_all', 'psychics_active'];
    for (const key of cacheKeys) {
      await this.cacheManager.del(key);
    }
  }

  /**
   * Add specialty to psychic profile
   */
  async addSpecialtyToPsychic(
    psychicId: number, 
    addSpecialtyDto: AddSpecialtyDto
  ): Promise<void> {
    // Check if psychic exists
    const psychic = await this.psychicProfileRepository.findOne({
      where: { id: psychicId }
    });

    if (!psychic) {
      throw new NotFoundException('Psychic profile not found');
    }

    // Check if specialty exists
    const specialty = await this.psychicProfileRepository.manager.findOne('SpecialtyEntity', {
      where: { id: addSpecialtyDto.specialtyId, isActive: true }
    });

    if (!specialty) {
      throw new NotFoundException('Specialty not found or inactive');
    }

    // Check if specialty already exists for this psychic
    const existingSpecialty = await this.psychicProfileRepository.manager.findOne('PsychicSpecialtyEntity', {
      where: {
        psychicProfileId: psychicId,
        specialtyId: addSpecialtyDto.specialtyId,
        isActive: true
      }
    });

    if (existingSpecialty) {
      throw new ConflictException('This specialty is already linked to the psychic profile');
    }

    // Create psychic-specialty relationship
    const psychicSpecialty = this.psychicProfileRepository.manager.create('PsychicSpecialtyEntity', {
      psychicProfileId: psychicId,
      specialtyId: addSpecialtyDto.specialtyId,
      experienceLevel: addSpecialtyDto.experienceLevel || 5,
      notes: addSpecialtyDto.notes,
      isActive: true
    } as any);

    await this.psychicProfileRepository.manager.save(psychicSpecialty);

    // Clear cache
    await this.clearPsychicCache();
  }

  /**
   * Remove specialty from psychic profile
   */
  async removeSpecialtyFromPsychic(psychicId: number, specialtyId: number): Promise<void> {
    const psychicSpecialty = await this.psychicProfileRepository.manager.findOne('PsychicSpecialtyEntity', {
      where: {
        psychicProfileId: psychicId,
        specialtyId: specialtyId,
        isActive: true
      }
    });

    if (!psychicSpecialty) {
      throw new NotFoundException('Specialty not found for this psychic profile');
    }

    // Soft delete by setting isActive to false
    psychicSpecialty.isActive = false;
    await this.psychicProfileRepository.manager.save(psychicSpecialty);

    // Clear cache
    await this.clearPsychicCache();
  }

 

  /**
   * Get all specialties for a psychic
   */
  async getPsychicSpecialties(psychicId: number): Promise<any[]> {
    const psychic = await this.psychicProfileRepository.findOne({
      where: { id: psychicId },
      relations: ['psychicSpecialties', 'psychicSpecialties.specialty']
    });

    if (!psychic) {
      throw new NotFoundException('Psychic profile not found');
    }

    return psychic.psychicSpecialties
      .filter(ps => ps.isActive)
      .map(ps => ({
        id: ps.specialty.id,
        name: ps.specialty.name,
        description: ps.specialty.description,
        experienceLevel: ps.experienceLevel,
        notes: ps.notes,
        addedAt: ps.createdAt
      }));
  }

 
}