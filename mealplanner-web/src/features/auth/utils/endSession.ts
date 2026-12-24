import { accessTokenStore } from "./accessTokenStore";
import { sessionHintStore } from "./sessionHintStore";

const SIGN_IN_PATH = "/auth/sign-in";

export function endSession(): void {
    accessTokenStore.remove();
    sessionHintStore.clear();
    // A full reload, not navigate(): it wipes the query cache and all other in-memory state at once.
    window.location.assign(SIGN_IN_PATH);
}
