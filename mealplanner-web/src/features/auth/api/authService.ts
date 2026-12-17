import axios from "axios"
import { baseUrl } from "../../../shared/utils/baseUrl";
import type { ChangePasswordDto, SignUpDto, UpdateAccountDto, UserResponse } from "@mealplanner/shared";


class AuthService {

    async signUp(signUp: SignUpDto) {
        return (await axios.post(`${baseUrl}/auth/sign-up`, signUp)).data
    }

    async getMe(): Promise<UserResponse> {
        return (await axios.get(`${baseUrl}/users/me`)).data
    }

    async updateMe(account: UpdateAccountDto): Promise<UserResponse> {
        return (await axios.patch(`${baseUrl}/users/me`, account)).data
    }

    async changeMyPassword(passwords: ChangePasswordDto): Promise<void> {
        await axios.post(`${baseUrl}/users/me/password`, passwords)
    }

}

const authService = new AuthService();
export default authService;
