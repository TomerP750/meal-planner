import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { MailIcon, UploadIcon, UserIcon } from "lucide-react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { updateAccountSchema, type UpdateAccountDto, type UserResponse } from "@mealplanner/shared";
import { Button } from "../../../shared/ui/Button/Button";
import { Input } from "../../../shared/ui/Input/Input";
import { zodResolver } from "../../../shared/utils/zodResolver";
import authService from "../../auth/api/authService";
import { SettingsLoadError, SettingsPageSkeleton } from "../shared/components/SettingsPageStatus";
import { SettingsSaveBar } from "../shared/components/SettingsSaveBar";

const ACCOUNT_QUERY_KEY = ["account"];

const AVATAR_IMAGE_TYPES = ["image/jpeg", "image/png"];
const AVATAR_MAX_SIZE_MB = 2;
const BYTES_PER_MB = 1024 * 1024;

// The editable fields of the account.
const toAccountFormValues = ({ firstName, lastName, email, avatarUrl }: UserResponse): UpdateAccountDto => ({
    firstName,
    lastName,
    email,
    avatarUrl,
});

/** /settings/account: name and email. The password is changed on the security tab. */
export default function AccountSettingsPage() {
    const queryClient = useQueryClient();

    const accountQuery = useQuery({ queryKey: ACCOUNT_QUERY_KEY, queryFn: authService.getMe });

    const {
        register,
        handleSubmit,
        reset,
        watch,
        formState: { errors, isDirty },
    } = useForm<UpdateAccountDto>({
        // Fills the form once the account arrives, and again after each save.
        values: accountQuery.data ? toAccountFormValues(accountQuery.data) : undefined,
        resolver: zodResolver(updateAccountSchema),
    });
    const avatarUrl = watch("avatarUrl");

    // TEMPORARY: the picked image is only previewed here; it is sent once the API has an upload endpoint.
    const fileInputRef = useRef<HTMLInputElement>(null);
    const [pickedImageUrl, setPickedImageUrl] = useState<string | null>(null);
    const [imageError, setImageError] = useState<string | null>(null);
    const previewUrl = pickedImageUrl ?? avatarUrl;

    // Frees the previous local preview when another image is picked or the page closes.
    useEffect(() => () => {
        if (pickedImageUrl) URL.revokeObjectURL(pickedImageUrl);
    }, [pickedImageUrl]);

    const pickImage = (event: ChangeEvent<HTMLInputElement>) => {
        const image = event.target.files?.[0];
        event.target.value = "";
        if (!image) return;
        if (!AVATAR_IMAGE_TYPES.includes(image.type)) {
            setImageError("Choose a JPG or PNG image.");
            return;
        }
        if (image.size > AVATAR_MAX_SIZE_MB * BYTES_PER_MB) {
            setImageError(`Choose an image of up to ${AVATAR_MAX_SIZE_MB} MB.`);
            return;
        }
        setImageError(null);
        setPickedImageUrl(URL.createObjectURL(image));
    };

    const { mutate: sendData, isPending, isError } = useMutation<UserResponse, Error, UpdateAccountDto>({
        mutationFn: authService.updateMe,
        onSuccess: (savedAccount) => {
            reset(toAccountFormValues(savedAccount));
            queryClient.invalidateQueries({ queryKey: ACCOUNT_QUERY_KEY });
        },
    });

    if (accountQuery.isPending) return <SettingsPageSkeleton />;
    if (accountQuery.isError) return <SettingsLoadError />;

    return (
        <form noValidate onSubmit={handleSubmit((values) => sendData(values))} className="flex w-full flex-col gap-6">
            <header className="flex flex-col gap-1.5">
                <h1 className="text-3xl font-bold tracking-tight text-foreground">Account</h1>
                <p className="text-muted-foreground">Your name and email.</p>
            </header>

            <section className="flex flex-col gap-5 rounded-2xl bg-surface p-5 shadow-card sm:p-6">
                <div className="mb-4 flex items-center gap-6">
                    <div className="flex size-24 shrink-0 items-center justify-center overflow-hidden rounded-md bg-primary/10 text-primary">
                        {previewUrl ? (
                            <img src={previewUrl} alt="Your avatar" className="size-full object-cover" />
                        ) : (
                            <UserIcon aria-hidden="true" size={40} strokeWidth={1.5} />
                        )}
                    </div>
                    <div className="flex flex-col items-center gap-1.5 text-center">
                        {/* `!` overrides the Button's own corners and hover colors. */}
                        <Button
                            variant="secondary"
                            size="sm"
                            className="rounded-none! hover:bg-primary! hover:text-primary-foreground!"
                            onClick={() => fileInputRef.current?.click()}
                        >
                            <UploadIcon aria-hidden="true" size={16} />
                            Upload photo
                        </Button>
                        <input
                            ref={fileInputRef}
                            type="file"
                            accept={AVATAR_IMAGE_TYPES.join(",")}
                            className="sr-only"
                            tabIndex={-1}
                            aria-hidden="true"
                            onChange={pickImage}
                        />
                        {imageError ? (
                            <p role="alert" className="text-xs font-medium text-danger">{imageError}</p>
                        ) : (
                            <p className="text-xs text-muted-foreground">JPG or PNG, up to {AVATAR_MAX_SIZE_MB} MB.</p>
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
