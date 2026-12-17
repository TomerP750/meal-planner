import axios from "axios"
import { baseUrl } from "../../../shared/utils/baseUrl";
import type {
    BodyMeasurementsDto,
    PlannerSettingsDto,
    TargetsEstimateResponse,
    UpdateBodyMeasurementsDto,
    UpdatePlannerSettingsDto,
} from "@mealplanner/shared";


class PlannerService {

    async getPlannerSettings(): Promise<PlannerSettingsDto> {
        return (await axios.get(`${baseUrl}/planner/settings`)).data
    }

    async updatePlannerSettings(settings: UpdatePlannerSettingsDto): Promise<PlannerSettingsDto> {
        return (await axios.patch(`${baseUrl}/planner/settings`, settings)).data
    }

    async estimateTargets(bodyMeasurements: BodyMeasurementsDto): Promise<TargetsEstimateResponse> {
        return (await axios.post(`${baseUrl}/planner/settings/estimate-targets`, bodyMeasurements)).data
    }

    async getBodyMeasurements(): Promise<BodyMeasurementsDto> {
        return (await axios.get(`${baseUrl}/body-measurements`)).data
    }

    async updateBodyMeasurements(bodyMeasurements: UpdateBodyMeasurementsDto): Promise<BodyMeasurementsDto> {
        return (await axios.patch(`${baseUrl}/body-measurements`, bodyMeasurements)).data
    }

}

const plannerService = new PlannerService();
export default plannerService;
