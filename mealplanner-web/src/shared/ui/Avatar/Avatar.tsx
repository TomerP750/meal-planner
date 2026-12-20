type AvatarProps = {
    imageUrl: string | null;
    firstName: string;
    lastName: string;
};

function toInitials(firstName: string, lastName: string): string {
    return `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase();
}

/**
 * A round user picture, or the user's initials when there is none. Decorative: the control
 * around it names the user (e.g. the account menu button's label).
 */
export function Avatar({ imageUrl, firstName, lastName }: AvatarProps) {
    if (imageUrl) {
        return <img src={imageUrl} alt="" className="size-9 shrink-0 rounded-full object-cover" />;
    }
    return (
        <span
            aria-hidden="true"
            className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-semibold text-primary-foreground"
        >
            {toInitials(firstName, lastName)}
        </span>
    );
}
