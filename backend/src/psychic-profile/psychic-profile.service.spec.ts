import { Test, TestingModule } from '@nestjs/testing';
import { PsychicProfileService } from './psychic-profile.service';

describe('PsychicProfileService', () => {
  let service: PsychicProfileService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [PsychicProfileService],
    }).compile();

    service = module.get<PsychicProfileService>(PsychicProfileService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
