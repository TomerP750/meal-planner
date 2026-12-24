import type { MealRating } from "@mealplanner/shared";
import { Minus, ThumbsDown, ThumbsUp, type LucideIcon } from "lucide-react";

type RatingOption = {
    rating: MealRating;
    label: string;
    icon: LucideIcon;
    selectedClassName: string;
    hoverClassName: string;
};

const RATING_OPTIONS: RatingOption[] = [
    {
        rating: "LIKE",
        label: "Like",
        icon: ThumbsUp,
        selectedClassName: "bg-primary text-primary-foreground",
        hoverClassName: "hover:bg-primary hover:text-primary-foreground",
    },
    {
        rating: "NEUTRAL",
        label: "Neutral",
        icon: Minus,
        selectedClassName: "bg-divider text-foreground",
        hoverClassName: "hover:bg-divider hover:text-foreground",
    },
    {
        rating: "DISLIKE",
        label: "Dislike",
        icon: ThumbsDown,
        selectedClassName: "bg-danger text-danger-foreground",
        hoverClassName: "hover:bg-danger hover:text-danger-foreground",
    },
];

type MealRatingButtonsProps = {
    mealName: string;
    selectedRating: MealRating;
    isDisabled: boolean;
    onRate: (rating: MealRating) => void;
};

export function MealRatingButtons({ mealName, selectedRating, isDisabled, onRate }: MealRatingButtonsProps) {
    return (
        <div
            role="group"
            aria-label={`Rate ${mealName}`}
            className="inline-flex shrink-0 gap-0.5 rounded-full border border-divider bg-surface p-0.5"
        >
            {RATING_OPTIONS.map(({ rating, label, icon: Icon, selectedClassName, hoverClassName }) => {
                const isSelected = rating === selectedRating;

                return (
                    <button
                        key={rating}
                        type="button"
                        aria-label={label}
                        aria-pressed={isSelected}
                        title={label}
                        onClick={() => {
                            if (!isSelected) onRate(rating);
                        }}
                        disabled={isDisabled}
                        className={`inline-flex size-8 items-center justify-center rounded-full transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50 motion-reduce:transition-none ${isSelected ? selectedClassName : `text-muted-foreground ${hoverClassName}`}`}
                    >
                        <Icon aria-hidden="true" size={16} />
                    </button>
                );
            })}
        </div>
    );
}
