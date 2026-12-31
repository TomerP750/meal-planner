import { createContext, useContext, useState } from "react";
import type { ReactNode } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import axios from "axios";
import type { AuthDto, SignInDto, SignUpDto, UserDto } from "@mealplanner/shared";
import authService from "../api/authService";
import { accessTokenStore } from "../utils/accessTokenStore";
import { endSession } from "../utils/endSession";
import { sessionHintStore } from "../utils/sessionHintStore";

const USER_QUERY_KEY = ["auth", "user"] as const;
const UNAUTHORIZED_STATUS = 401;

type AuthState = {
    user: UserDto | null;
    isLoading: boolean;
};

type AuthContextValue = AuthState & {
    signIn: (signIn: SignInDto) => Promise<void>;
    signUp: (signUp: SignUpDto) => Promise<void>;
    /** Signs the visitor in to the shared demo account. */
    startDemo: () => Promise<void>;
    logout: () => Promise<void>;
    /** Replaces the signed-in user after an account change, so the navbar shows it right away. */
    updateUser: (user: UserDto) => void;
};

const AuthContext = createContext<AuthContextValue | null>(null);

/** On page load: trades the refresh cookie for a new access token and the user, or null when signed out. */
async function restoreSession(): Promise<UserDto | null> {
    try {
        const { accessToken, user } = await authService.refresh();
        accessTokenStore.set(accessToken);
        return user;
    } catch (error) {
        if (axios.isAxiosError(error) && error.response?.status === UNAUTHORIZED_STATUS) {
            sessionHintStore.clear();
            return null;
        }
        throw error;
    }
}

export function AuthProvider({ children }: { children: ReactNode }) {
    const queryClient = useQueryClient();

    // Read once on mount: signing in later sets the user directly, without this query.
    const [hasSessionHint] = useState(sessionHintStore.exists);

    // The user is server state, so TanStack Query holds it. A disabled query reports
    // isLoading false, so a visitor who never signed in doesn't wait for anything.
    const { data: user = null, isLoading } = useQuery({
        queryKey: USER_QUERY_KEY,
        queryFn: restoreSession,
        enabled: hasSessionHint,
        retry: false,
        staleTime: Infinity,
    });

    const applyAuthDto = ({ accessToken, user }: AuthDto) => {
        accessTokenStore.set(accessToken);
        sessionHintStore.set();
        queryClient.setQueryData(USER_QUERY_KEY, user);
    };

    const value: AuthContextValue = {
        user,
        isLoading,
        signIn: async (signIn) => applyAuthDto(await authService.signIn(signIn)),
        signUp: async (signUp) => applyAuthDto(await authService.signUp(signUp)),
        startDemo: async () => applyAuthDto(await authService.startDemo()),
        logout: async () => {
            try {
                await authService.signOut();
            } catch (error) {
                // Signing out locally must still happen; the server's session expires on its own.
                console.error(error);
            } finally {
                endSession();
            }
        },
        updateUser: (updatedUser) => queryClient.setQueryData(USER_QUERY_KEY, updatedUser),
    };

    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
    const context = useContext(AuthContext);
    if (!context) {
        throw new Error("useAuth must be used inside AuthProvider");
    }
    return context;
}
