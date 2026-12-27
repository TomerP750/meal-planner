import { Body, Controller, Get, Patch } from '@nestjs/common';
import { CurrentUserId } from '../auth/decorators/current-user-id.decorator';
import {
  updateBodyMeasurementsSchema,
  type BodyMeasurementsDto,
  type UpdateBodyMeasurementsDto,
} from './body-measurements.schemas';
import { BodyMeasurementsService } from './body-measurements.service';

// One measurements row per user, so routes take no id: the user comes from the session.
@Controller('api/body-measurements')
export class BodyMeasurementsController {
  constructor(
    private readonly bodyMeasurementsService: BodyMeasurementsService,
  ) {}

  @Get()
  getMine(@CurrentUserId() userId: string): Promise<BodyMeasurementsDto> {
    return this.bodyMeasurementsService.getByUserId(userId);
  }

  @Patch()
  updateMine(
    @CurrentUserId() userId: string,
    @Body({ schema: updateBodyMeasurementsSchema })
    body: UpdateBodyMeasurementsDto,
  ): Promise<BodyMeasurementsDto> {
    return this.bodyMeasurementsService.update(userId, body);
  }
}
