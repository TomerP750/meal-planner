import { useRef, type ChangeEvent } from "react";
import { MailIcon, UploadIcon, UserIcon } from "lucide-react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { AVATAR_CONTENT_TYPES, updateAccountSchema, type UpdateAccountDto, type UserDto } from "@mealplanner/shared";
import { Button } from "../../../shared/ui/Button/Button";
import { Input } from "../../../shared/ui/Input/Input";
import { zodResolver } from "../../../shared/utils/zodResolver";
import authService from "../../auth/api/authService";
import { useAuth } from "../../auth/context/AuthContext";
import usersService from "../../users/api/usersService";
import { SettingsLoadError, SettingsPageSkeleton } from "../shared/components/SettingsPageStatus";
import { SettingsSaveBar } from "../shared/components/SettingsSaveBar";
import { getAvatarErrorMessage } from "./avatarErrorMessage";

const ACCOUNT_QUERY_KEY = ["account"];

// The fields saved with the form. The photo is saved on its own, as soon as it is picked.
const toAccountFormValues = ({ firstName, lastName, email }: UserDto): UpdateAccountDto => ({
    firstName,
    lastName,
    email,
});

/** /settings/account: photo, name and email. The password is changed on the security tab. */
export default function AccountSettingsPage() {
    const queryClient = useQueryClient();
    const { updateUser } = useAuth();
    const photoInputRef = useRef<HTMLInputElement>(null);

    const accountQuery = useQuery({ queryKey: ACCOUNT_QUERY_KEY, queryFn: authService.getMe });

    const {
        register,
        handleSubmit,
        reset,
        formState: { errors, isDirty },
    } = useForm<UpdateAccountDto>({
        // Fills the form once the account arrives, and again after each save.
        values: accountQuery.data ? toAccountFormValues(accountQuery.data) : undefined,
        resolver: zodResolver(updateAccountSchema),
    });

    const { mutate: sendData, isPending, isError } = useMutation<UserDto, Error, UpdateAccountDto>({
        mutationFn: authService.updateMe,
        onSuccess: (savedAccount) => {
            reset(toAccountFormValues(savedAccount));
            queryClient.invalidateQueries({ queryKey: ACCOUNT_QUERY_KEY });
        },
    });

    const {
        mutate: uploadPhoto,
        isPending: isUploadingPhoto,
        error: photoError,
    } = useMutation<UserDto, Error, File>({
        mutationFn: usersService.uploadMyAvatar,
        onSuccess: (savedAccount) => {
            queryClient.setQueryData(ACCOUNT_QUERY_KEY, savedAccount);
            updateUser(savedAccount);
        },
    });

    const handlePhotoPicked = (event: ChangeEvent<HTMLInputElement>) => {
        const photo = event.target.files?.[0];
        // Without this, picking the same file again after an error does nothing.
        event.target.value = "";
        if (photo) uploadPhoto(photo);
    };

    if (accountQuery.isPending) return <SettingsPageSkeleton />;
    if (accountQuery.isError) return <SettingsLoadError />;

    const { avatarUrl } = accountQuery.data;

    return (
        <form noValidate onSubmit={handleSubmit((values) => sendData(values))} className="flex w-full flex-col gap-6">
            <header className="flex flex-col gap-1.5">
                <h1 className="text-3xl font-bold tracking-tight text-foreground">Account</h1>
                <p className="text-muted-foreground">Your photo, name and email.</p>
            </header>

            <section className="flex flex-col gap-5 rounded-2xl bg-surface p-5 shadow-card sm:p-6">
                <div className="mb-4 flex items-center gap-6">
                    <div className="flex size-24 shrink-0 items-center justify-center overflow-hidden rounded-md bg-primary/10 text-primary">
                        {avatarUrl ? (
                            <img src={avatarUrl} alt="Your avatar" className="size-full object-cover" />
                        ) : (
                            <UserIcon aria-hidden="true" size={40} strokeWidth={1.5} />
                        )}
                    </div>
                    <div className="flex flex-col items-center gap-1.5 text-center">
                        <input
                            ref={photoInputRef}
                            type="file"
                            accept={AVATAR_CONTENT_TYPES.join(",")}
                            onChange={handlePhotoPicked}
                            className="hidden"
                        />
                        {/* `!` overrides the Button's own corners and hover colors. */}
                        <Button
                            variant="secondary"
                            size="sm"
                            isLoading={isUploadingPhoto}
                            onClick={() => photoInputRef.current?.click()}
                            className="rounded-none! hover:bg-primary! hover:text-primary-foreground!"
                        >
                            {!isUploadingPhoto && <UploadIcon aria-hidden="true" size={16} />}
                            Upload photo
                        </Button>
                        <p className="text-xs text-muted-foreground">JPG or PNG, up to 2 MB.</p>
                        {photoError && (
                            <p role="alert" className="text-sm font-medium text-danger">
                                {getAvatarErrorMessage(photoError)}
                            </p>
                        )}
                    </div>
                </div>

                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 sm:gap-4">
                    <Input
                        label="First name"
                        required
                        icon={UserIcon}
                        autoComplete="given-name"
                        error={errors.firstName?.message}
                        {...register("firstName")}
                    />
                    <Input
                        label="Last name"
                        required
                        autoComplete="family-name"
                        error={errors.lastName?.message}
                        {...register("lastName")}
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
                    error={errors.email?.message}
                    {...register("email")}
                />
            </section>

            {isDirty && <SettingsSaveBar isPending={isPending} isError={isError} onDiscard={() => reset()} />}
        </form>
    );
}
