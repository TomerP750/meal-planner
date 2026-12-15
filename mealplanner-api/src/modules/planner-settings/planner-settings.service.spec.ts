import { Test, TestingModule } from '@nestjs/testing';
import { PlannerSettingsService } from './planner-settings.service';

describe('PlannerSettingsService', () => {
  let service: PlannerSettingsService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [PlannerSettingsService],
    }).compile();

    service = module.get<PlannerSettingsService>(PlannerSettingsService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
