import axios from "axios"
import type { SignUpDto } from "@mealplanner/shared";
import { baseUrl } from "../../../shared/utils/baseUrl";


class AuthService {

    async signUp(signUp: SignUpDto) {
        return (await axios.post(`${baseUrl}/auth/sign-up`, signUp)).data
    }

}

const authService = new AuthService();
export default authService;
