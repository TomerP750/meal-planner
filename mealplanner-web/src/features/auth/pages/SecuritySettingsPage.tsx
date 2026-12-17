import { useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { changePasswordSchema, NEW_PASSWORD_MAX_LENGTH, PASSWORD_MIN_LENGTH, type ChangePasswordDto } from "@mealplanner/shared";
import { Button } from "../../../shared/ui/Button/Button";
import { PasswordInput } from "../../../shared/ui/PasswordInput/PasswordInput";
import { zodResolver } from "../../../shared/utils/zodResolver";

// The confirmation must match before the request is sent.
const changePasswordFormSchema = changePasswordSchema.refine(
    ({ newPassword, confirmNewPassword }) => newPassword === confirmNewPassword,
    { path: ["confirmNewPassword"], error: "The passwords don't match" },
);

const EMPTY_PASSWORDS: ChangePasswordDto = { currentPassword: "", newPassword: "", confirmNewPassword: "" };

/** /settings/security: change the password. */
export default function SecuritySettingsPage() {
    const {
        register,
        handleSubmit,
        reset,
        formState: { errors },
    } = useForm<ChangePasswordDto>({
        defaultValues: EMPTY_PASSWORDS,
        resolver: zodResolver(changePasswordFormSchema),
    });

    // POST api/users/me/password, wired up once the web app has a session.
    const { mutate: sendData, isPending, isError, isSuccess } = useMutation<void, Error, ChangePasswordDto>({
        mutationFn: async () => { },
        onSuccess: () => reset(EMPTY_PASSWORDS),
    });

    return (
        <form noValidate onSubmit={handleSubmit((values) => sendData(values))} className="flex w-full flex-col gap-6">
            <header className="flex flex-col gap-1.5">
                <h1 className="text-3xl font-bold tracking-tight text-foreground">Security</h1>
                <p className="text-muted-foreground">Change the password you sign in with.</p>
            </header>

            <section className="flex flex-col gap-5 rounded-2xl bg-surface p-5 shadow-card sm:p-6">
                <h2 className="text-lg font-bold text-foreground">Change password</h2>

                <PasswordInput
                    label="Current password"
                    required
                    autoComplete="current-password"
                    error={errors.currentPassword?.message}
                    {...register("currentPassword")}
                />

                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 sm:gap-4">
                    <PasswordInput
                        label="New password"
                        required
                        autoComplete="new-password"
                        hint={`${PASSWORD_MIN_LENGTH}–${NEW_PASSWORD_MAX_LENGTH} characters, with a letter and a number`}
                        error={errors.newPassword?.message}
                        {...register("newPassword")}
                    />
                    <PasswordInput
                        label="Confirm new password"
                        required
                        autoComplete="new-password"
                        error={errors.confirmNewPassword?.message}
                        {...register("confirmNewPassword")}
                    />
                </div>

                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    {isError && (
                        <p role="alert" className="text-sm font-medium text-danger">
                            Your password couldn't be changed. Please try again.
                        </p>
                    )}
                    {isSuccess && (
                        <p role="status" className="text-sm font-medium text-success">
                            Your password was changed.
                        </p>
                    )}
                    <Button type="submit" isLoading={isPending} className="sm:ml-auto">
                        Change password
                    </Button>
                </div>
            </section>
        </form>
    );
}
