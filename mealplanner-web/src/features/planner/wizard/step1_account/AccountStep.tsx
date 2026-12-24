import { MailIcon, UserIcon } from "lucide-react";
import { useFormContext } from "react-hook-form";
import { PASSWORD_MIN_LENGTH } from "@mealplanner/shared";
import { Input } from "../../../../shared/ui/Input/Input";
import { PasswordInput } from "../../../../shared/ui/PasswordInput/PasswordInput";
import type { SignUpFormStepsValues } from "../../shared/models/SignUpFormStepsValues";

export default function AccountStep() {
    const {
        register,
        formState: { errors },
    } = useFormContext<SignUpFormStepsValues>();
    const accountErrors = errors.account;

    return (
            <div className="flex flex-col gap-5">
                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 sm:gap-4">
                    <Input
                        label="First name"
                        required
                        icon={UserIcon}
                        autoComplete="given-name"
                        placeholder="Jane"
                        error={accountErrors?.firstName?.message}
                        {...register("account.firstName")}
                    />
                    <Input
                        label="Last name"
                        required
                        autoComplete="family-name"
                        placeholder="Doe"
                        error={accountErrors?.lastName?.message}
                        {...register("account.lastName")}
                    />
                </div>

                <Input
                    label="Email"
                    required
                    type="email"
                    icon={MailIcon}
                    autoComplete="email"
                    inputMode="email"
                    spellCheck={false}
                    placeholder="you@example.com"
                    error={accountErrors?.email?.message}
                    {...register("account.email")}
                />

                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 sm:gap-4">
                    <PasswordInput
                        label="Password"
                        required
                        autoComplete="new-password"
                        placeholder="Create a password"
                        hint={`At least ${PASSWORD_MIN_LENGTH} characters`}
                        error={accountErrors?.password?.message}
                        {...register("account.password", { deps: ["account.confirmPassword"] })}
                    />
                    <PasswordInput
                        label="Confirm password"
                        required
                        autoComplete="new-password"
                        placeholder="Repeat your password"
                        error={accountErrors?.confirmPassword?.message}
                        {...register("account.confirmPassword")}
                    />
                </div>
            </div>
    );
}
