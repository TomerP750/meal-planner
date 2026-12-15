import { Test, TestingModule } from '@nestjs/testing';
import { PlannerSettingsController } from './planner-settings.controller';
import { PlannerSettingsService } from './planner-settings.service';

describe('PlannerSettingsController', () => {
  let controller: PlannerSettingsController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [PlannerSettingsController],
      providers: [PlannerSettingsService],
    }).compile();

    controller = module.get<PlannerSettingsController>(PlannerSettingsController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
