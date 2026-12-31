import axios from "axios";
import { readServerMessage } from "../../../shared/utils/readServerMessage";

const FIRST_SERVER_ERROR_STATUS = 500;
const UPLOAD_FAILED_MESSAGE = "Your photo couldn't be uploaded. Please try again.";

/** The API's own message when it refuses the photo (wrong type, too large, demo account), else a general one. */
export function getAvatarErrorMessage(error: unknown): string {
    if (!axios.isAxiosError(error) || !error.response) return UPLOAD_FAILED_MESSAGE;

    const { status, data } = error.response;
    if (status >= FIRST_SERVER_ERROR_STATUS) return UPLOAD_FAILED_MESSAGE;
    return readServerMessage(data) ?? UPLOAD_FAILED_MESSAGE;
}
