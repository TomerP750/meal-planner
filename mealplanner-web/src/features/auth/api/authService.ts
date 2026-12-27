import axios from "axios"
import { baseUrl } from "../../../shared/utils/baseUrl";
import type {
    AuthDto,
    ChangePasswordDto,
    SignInDto,
    SignUpDto,
    UpdateAccountDto,
    UserDto,
} from "@mealplanner/shared";


class AuthService {

    async signIn(signIn: SignInDto): Promise<AuthDto> {
        return (await axios.post(`${baseUrl}/auth/sign-in`, signIn)).data
    }

    async signUp(signUp: SignUpDto): Promise<AuthDto> {
        return (await axios.post(`${baseUrl}/auth/sign-up`, signUp)).data
    }

    async startDemo(): Promise<AuthDto> {
        return (await axios.post(`${baseUrl}/auth/start-demo`)).data
    }

    async refresh(): Promise<AuthDto> {
        return (await axios.post(`${baseUrl}/auth/refresh`)).data
    }

    async signOut(): Promise<void> {
        await axios.post(`${baseUrl}/auth/sign-out`)
    }

    async getMe(): Promise<UserDto> {
        return (await axios.get(`${baseUrl}/users/me`)).data
    }

    async updateMe(account: UpdateAccountDto): Promise<UserDto> {
        return (await axios.patch(`${baseUrl}/users/me`, account)).data
    }

    async changeMyPassword(passwords: ChangePasswordDto): Promise<void> {
        await axios.post(`${baseUrl}/users/me/password`, passwords)
    }

}

const authService = new AuthService();
export default authService;
