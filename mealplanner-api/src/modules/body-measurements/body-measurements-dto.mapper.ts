import type { BodyMeasurements } from '../../generated/prisma/client';
import type { BodyMeasurementsDto } from './body-measurements.schemas';

export function toBodyMeasurementsDto({
  heightCm,
  weightKg,
  age,
  activityLevel,
  equationOption,
}: BodyMeasurements): BodyMeasurementsDto {
  return { heightCm, weightKg, age, activityLevel, equationOption };
}
