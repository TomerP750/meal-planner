import { Controller } from '@nestjs/common';
import { SettingsService } from './settings.service';

@Controller('planner/settings')
export class SettingsController {
  constructor(private readonly settingsService: SettingsService) {}
}
