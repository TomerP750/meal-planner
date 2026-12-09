import axios from "axios"
import type { OnboardingFormValues } from "../../planner/shared/models/OnboardingFormValues";
import { baseUrl } from "../../../shared/utils/baseUrl";


class AuthService {

    async signUp(data: OnboardingFormValues) {
        return (await axios.post(`${baseUrl}/auth/sign-up`, data)).data
    }

}

const authService = new AuthService();
export default authService;