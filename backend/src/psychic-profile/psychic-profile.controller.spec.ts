import { Test, TestingModule } from '@nestjs/testing';
import { PsychicProfileController } from './psychic-profile.controller';
import { PsychicProfileService } from './psychic-profile.service';

describe('PsychicProfileController', () => {
  let controller: PsychicProfileController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [PsychicProfileController],
      providers: [PsychicProfileService],
    }).compile();

    controller = module.get<PsychicProfileController>(PsychicProfileController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
