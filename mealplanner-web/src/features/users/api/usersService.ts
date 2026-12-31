import axios from "axios"
import { baseUrl } from "../../../shared/utils/baseUrl";
import type { UserDto } from "@mealplanner/shared";


class UsersService {

    async uploadMyAvatar(avatar: File): Promise<UserDto> {
        return (await axios.postForm(`${baseUrl}/users/me/avatar`, { avatar })).data
    }

}

const usersService = new UsersService();
export default usersService;
