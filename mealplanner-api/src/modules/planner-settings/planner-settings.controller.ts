import { Controller } from '@nestjs/common';
import { PlannerSettingsService } from './planner-settings.service';

@Controller('api/planner/settings')
export class PlannerSettingsController {
  constructor(private readonly plannerSettingsService: PlannerSettingsService) {}
}
