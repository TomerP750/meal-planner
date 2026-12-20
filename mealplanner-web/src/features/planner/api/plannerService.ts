import axios from "axios"
import { baseUrl } from "../../../shared/utils/baseUrl";
import type {
    BodyMeasurementsDto,
    PlannerSettingsDto,
    TargetsEstimateDto,
    UpdateBodyMeasurementsDto,
    UpdatePlannerSettingsDto,
    WeeklyMealPlanDto,
} from "@mealplanner/shared";


class PlannerService {

    async getPlannerSettings(): Promise<PlannerSettingsDto> {
        return (await axios.get(`${baseUrl}/planner/settings`)).data
    }

    async updatePlannerSettings(settings: UpdatePlannerSettingsDto): Promise<PlannerSettingsDto> {
        return (await axios.patch(`${baseUrl}/planner/settings`, settings)).data
    }

    async estimateTargets(bodyMeasurements: BodyMeasurementsDto): Promise<TargetsEstimateDto> {
        return (await axios.post(`${baseUrl}/planner/settings/estimate-targets`, bodyMeasurements)).data
    }

    async getBodyMeasurements(): Promise<BodyMeasurementsDto> {
        return (await axios.get(`${baseUrl}/body-measurements`)).data
    }

    async updateBodyMeasurements(bodyMeasurements: UpdateBodyMeasurementsDto): Promise<BodyMeasurementsDto> {
        return (await axios.patch(`${baseUrl}/body-measurements`, bodyMeasurements)).data
    }

    async getMealPlanByWeek(weekStartDate: string): Promise<WeeklyMealPlanDto> {
        return (await axios.get(`${baseUrl}/planner/meal-plans/week/${weekStartDate}`)).data
    }

    async toggleMealConsumed(mealPlanId: string, mealId: string): Promise<boolean> {
        return (await axios.post(`${baseUrl}/planner/meal-plans/${mealPlanId}/meals/${mealId}/toggle-consumed`)).data
    }

}

const plannerService = new PlannerService();
export default plannerService;
