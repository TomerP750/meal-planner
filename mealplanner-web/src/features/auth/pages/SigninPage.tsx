import { MailIcon } from "lucide-react";
import { useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { useLocation, useNavigate } from "react-router-dom";
import axios from "axios";
import { signInSchema, type SignInDto } from "@mealplanner/shared";
import { useAuth } from "../context/AuthContext";
import type { SignInRedirectState } from "../components/ProtectedRoute";
import { AuthLogo } from "../components/AuthLogo";
import { AuthHeading } from "../components/AuthHeading";
import { AuthSwitchLink } from "../components/AuthSwitchLink";
import { Input } from "../../../shared/ui/Input/Input";
import { PasswordInput } from "../../../shared/ui/PasswordInput/PasswordInput";
import { Button } from "../../../shared/ui/Button/Button";
import { zodResolver } from "../../../shared/utils/zodResolver";

const DEFAULT_PAGE_AFTER_SIGN_IN = "/dashboard";
const UNAUTHORIZED_STATUS = 401;
const TOO_MANY_REQUESTS_STATUS = 429;

/** What to tell the user when sign-in fails, by the API's status code. */
function toSignInErrorMessage(error: Error): string {
    const status = axios.isAxiosError(error) ? error.response?.status : undefined;
    if (status === UNAUTHORIZED_STATUS) {
        return "Wrong email or password.";
    }
    if (status === TOO_MANY_REQUESTS_STATUS) {
        return "Too many attempts. Please wait a few minutes and try again.";
    }
    return "You couldn't be signed in. Please try again.";
}

export default function SigninPage() {
    const navigate = useNavigate();
    const location = useLocation();
    const { signIn } = useAuth();
    // ProtectedRoute sends the page a signed-out visitor asked for; without one, go to the dashboard.
    const redirectState = location.state as SignInRedirectState | null;
    const pageAfterSignIn = redirectState?.from ?? DEFAULT_PAGE_AFTER_SIGN_IN;
    const {
        register,
        handleSubmit,
        formState: { errors },
    } = useForm<SignInDto>({
        defaultValues: { email: "", password: "" },
        resolver: zodResolver(signInSchema),
    });

    const { mutate: sendSignIn, isPending, error } = useMutation<void, Error, SignInDto>({
        mutationFn: signIn,
        onSuccess: () => navigate(pageAfterSignIn, { replace: true }),
    });

    return (
        <section aria-labelledby="signin-title" className="flex w-full max-w-sm flex-col gap-8">
            <header className="flex flex-col items-center gap-8">
                <AuthLogo />
                <AuthHeading
                    id="signin-title"
                    title="Welcome back"
                    description="Sign in to continue planning your healthy week."
                    className="items-center text-center"
                />
            </header>

            <form noValidate onSubmit={handleSubmit((values) => sendSignIn(values))} className="flex flex-col gap-5">
                {error && (
                    <p role="alert" className="rounded-xl bg-danger-surface p-3 text-sm font-medium text-danger">
                        {toSignInErrorMessage(error)}
                    </p>
                )}

                <Input
                    label="Email"
                    type="email"
                    icon={MailIcon}
                    autoComplete="email"
                    placeholder="you@example.com"
                    error={errors.email?.message}
                    {...register("email")}
                />

                <PasswordInput
                    label="Password"
                    autoComplete="current-password"
                    placeholder="Enter your password"
                    error={errors.password?.message}
                    {...register("password")}
                />

                <Button type="submit" isLoading={isPending} className="mt-2 w-full">
                    Sign in
                </Button>
            </form>

            <AuthSwitchLink
                prompt="Don't have an account?"
                to="/auth/sign-up"
                label="Sign up"
                className="text-center"
            />
        </section>
    );
}
