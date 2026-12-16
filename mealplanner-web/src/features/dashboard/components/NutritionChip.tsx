import type { NutritionDisplay } from "../constants/nutritionDisplay";
import { formatWholeNumber } from "../utils/formatters";

type NutritionChipProps = {
    display: NutritionDisplay;
    value: number;
};

/** The nutrient's colored icon followed by its value, such as "42 g" of protein. */
export function NutritionChip({ display, value }: NutritionChipProps) {
    const { icon: Icon, label, unit, textClassName } = display;

    return (
        <span title={label} className="inline-flex items-center gap-1 text-xs font-semibold text-foreground">
            <Icon aria-hidden="true" size={14} strokeWidth={2} className={textClassName} />
            {formatWholeNumber(value)} {unit}
            <span className="sr-only">{label}</span>
        </span>
    );
}
