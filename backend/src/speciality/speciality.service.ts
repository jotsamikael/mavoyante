// backend/src/specialty/specialty.service.ts
import { Injectable, NotFoundException, ConflictException, Inject } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { SpecialtyResponseDto } from './dto/specialty-response.dto';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { Cache } from 'cache-manager';
import { CreateSpecialtyDto } from './dto/create-speciality.dto';
import { UpdateSpecialtyDto } from './dto/update-speciality.dto';
import { SpecialtyEntity } from './entities/speciality.entity';

@Injectable()
export class SpecialityService {
  constructor(
    @InjectRepository(SpecialtyEntity)
    private specialtyRepository: Repository<SpecialtyEntity>,
    @Inject(CACHE_MANAGER) private cacheManager: Cache,
  ) {}

  /**
   * Create a new specialty
   */
  async create(createSpecialtyDto: CreateSpecialtyDto): Promise<SpecialtyResponseDto> {
    // Check if specialty with same slug already exists
    const existingSpecialty = await this.specialtyRepository.findOne({
      where: { slug: createSpecialtyDto.slug }
    });

    if (existingSpecialty) {
      throw new ConflictException('Specialty with this slug already exists');
    }

    const specialty = this.specialtyRepository.create(createSpecialtyDto);
    const savedSpecialty = await this.specialtyRepository.save(specialty);

    // Clear cache
    await this.clearSpecialtyCache();

    return this.mapToResponseDto(savedSpecialty);
  }

  /**
   * Get all active specialties
   */
  async findAll(): Promise<SpecialtyResponseDto[]> {
    const cacheKey = 'specialties_all';
    const cached = await this.cacheManager.get<SpecialtyResponseDto[]>(cacheKey);
    
    if (cached) {
      return cached;
    }

    const specialties = await this.specialtyRepository.find({
      where: { isActive: true },
      order: { name: 'ASC' },
    });

    const result = specialties.map(specialty => this.mapToResponseDto(specialty));
    
    // Cache for 10 minutes
    await this.cacheManager.set(cacheKey, result, 600000);
    
    return result;
  }

  /**
   * Get specialty by ID
   */
  async findOne(id: number): Promise<SpecialtyResponseDto> {
    const specialty = await this.specialtyRepository.findOne({
      where: { id },
    });

    if (!specialty) {
      throw new NotFoundException(`Specialty with ID ${id} not found`);
    }

    return this.mapToResponseDto(specialty);
  }

  /**
   * Get specialty by slug
   */
  async findBySlug(slug: string): Promise<SpecialtyResponseDto> {
    const specialty = await this.specialtyRepository.findOne({
      where: { slug },
    });

    if (!specialty) {
      throw new NotFoundException(`Specialty with slug '${slug}' not found`);
    }

    return this.mapToResponseDto(specialty);
  }

  /**
   * Update specialty
   */
  async update(id: number, updateSpecialtyDto: UpdateSpecialtyDto): Promise<SpecialtyResponseDto> {
    const specialty = await this.specialtyRepository.findOne({ where: { id } });

    if (!specialty) {
      throw new NotFoundException(`Specialty with ID ${id} not found`);
    }

    // Check slug uniqueness if slug is being updated
    if (updateSpecialtyDto.slug && updateSpecialtyDto.slug !== specialty.slug) {
      const existingSpecialty = await this.specialtyRepository.findOne({
        where: { slug: updateSpecialtyDto.slug }
      });

      if (existingSpecialty) {
        throw new ConflictException('Specialty with this slug already exists');
      }
    }

    Object.assign(specialty, updateSpecialtyDto);
    const updatedSpecialty = await this.specialtyRepository.save(specialty);

    // Clear cache
    await this.clearSpecialtyCache();

    return this.mapToResponseDto(updatedSpecialty);
  }

  /**
   * Delete specialty (soft delete)
   */
  async remove(id: number): Promise<void> {
    const specialty = await this.specialtyRepository.findOne({ where: { id } });
    
    if (!specialty) {
      throw new NotFoundException(`Specialty with ID ${id} not found`);
    }

    await this.specialtyRepository.softDelete(id);

    // Clear cache
    await this.clearSpecialtyCache();
  }

  /**
   * Seed default specialties
   */
  async seedDefaultSpecialties(): Promise<void> {
    const defaultSpecialties = [
      {
        slug: 'clairvoyance',
        name: 'Clairvoyance',
        description: 'The ability to perceive information about events, people, or objects through extrasensory perception',
        icon: '��',
        metadata: { category: 'divination', difficulty: 'intermediate' }
      },
      {
        slug: 'tarot-reading',
        name: 'Tarot Card Reading',
        description: 'Divination using tarot cards to gain insight into past, present, and future events',
        icon: '��',
        metadata: { category: 'divination', difficulty: 'beginner' }
      },
      {
        slug: 'dream-interpretation',
        name: 'Dream Interpretation',
        description: 'Analysis and interpretation of dreams to provide guidance and insight',
        icon: '��',
        metadata: { category: 'psychology', difficulty: 'intermediate' }
      },
      {
        slug: 'astrology',
        name: 'Astrology',
        description: 'Study of celestial bodies and their influence on human affairs and natural world',
        icon: '⭐',
        metadata: { category: 'divination', difficulty: 'advanced' }
      },
      {
        slug: 'mediumship',
        name: 'Mediumship',
        description: 'Communication with spirits of the deceased to provide messages and closure',
        icon: '��',
        metadata: { category: 'spiritual', difficulty: 'advanced' }
      },
      {
        slug: 'crystal-healing',
        name: 'Crystal Healing',
        description: 'Use of crystals and gemstones to promote physical, emotional, and spiritual healing',
        icon: '��',
        metadata: { category: 'healing', difficulty: 'intermediate' }
      },
      {
        slug: 'numerology',
        name: 'Numerology',
        description: 'Study of numbers and their mystical significance in human life',
        icon: '��',
        metadata: { category: 'divination', difficulty: 'beginner' }
      },
      {
        slug: 'palmistry',
        name: 'Palmistry',
        description: 'Reading of palm lines and features to predict future and analyze personality',
        icon: '✋',
        metadata: { category: 'divination', difficulty: 'intermediate' }
      }
    ];

    for (const specialtyData of defaultSpecialties) {
      const existing = await this.specialtyRepository.findOne({
        where: { slug: specialtyData.slug }
      });

      if (!existing) {
        await this.specialtyRepository.save(specialtyData);
        console.log(`🟢 Specialty '${specialtyData.name}' created`);
      } else {
        console.log(`🟡 Specialty '${specialtyData.name}' already exists`);
      }
    }
  }

  /**
   * Update psychic count for a specialty
   */
  async updatePsychicCount(specialtyId: number): Promise<void> {
    const count = await this.specialtyRepository
      .createQueryBuilder('specialty')
      .leftJoin('specialty.psychics', 'psychic')
      .where('specialty.id = :specialtyId', { specialtyId })
      .andWhere('psychic.status = :status', { status: 'active' })
      .getCount();

    await this.specialtyRepository.update(specialtyId, { psychicCount: count });
  }

  private mapToResponseDto(specialty: SpecialtyEntity): SpecialtyResponseDto {
    return {
      id: specialty.id,
      slug: specialty.slug,
      name: specialty.name,
      description: specialty.description,
      icon: specialty.icon,
      isActive: specialty.isActive,
      psychicCount: specialty.psychicCount,
      metadata: specialty.metadata,
      createdAt: specialty.createdAt,
      updatedAt: specialty.updatedAt,
    };
  }

  private async clearSpecialtyCache(): Promise<void> {
    const cacheKeys = ['specialties_all'];
    for (const key of cacheKeys) {
      await this.cacheManager.del(key);
    }
  }
}