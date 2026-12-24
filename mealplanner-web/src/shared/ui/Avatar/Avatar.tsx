type AvatarProps = {
    imageUrl: string | null;
    firstName: string;
    lastName: string;
    size?: "sm" | "md";
};

const sizeClassName = {
    sm: "size-6 text-[0.625rem]",
    md: "size-9 text-sm",
};

function toInitials(firstName: string, lastName: string): string {
    return `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase();
}

/**
 * A round user picture, or the user's initials when there is none. Decorative: the control
 * around it names the user (e.g. the account menu button's label).
 */
export function Avatar({ imageUrl, firstName, lastName, size = "md" }: AvatarProps) {
    if (imageUrl) {
        return <img src={imageUrl} alt="" className={`shrink-0 rounded-full object-cover ${sizeClassName[size]}`} />;
    }
    return (
        <span
            aria-hidden="true"
            className={`flex shrink-0 items-center justify-center rounded-full bg-primary font-semibold text-primary-foreground ${sizeClassName[size]}`}
        >
            {toInitials(firstName, lastName)}
        </span>
    );
}
