import { Module } from '@nestjs/common';
import { BodyMeasurementsController } from './body-measurements.controller';
import { BodyMeasurementsRepository } from './body-measurements.repository';
import { BodyMeasurementsService } from './body-measurements.service';

@Module({
  controllers: [BodyMeasurementsController],
  providers: [BodyMeasurementsService, BodyMeasurementsRepository],
})
export class BodyMeasurementsModule {}
