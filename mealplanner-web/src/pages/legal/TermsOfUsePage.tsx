import { TriangleAlertIcon } from "lucide-react";
import { LegalDocument, type LegalSection } from "./LegalDocument";

const LAST_UPDATED = "December 27, 2026";

const SECTIONS: readonly LegalSection[] = [
    {
        id: "health",
        title: "Not medical advice",
        content: (
            <p>
                Calories, macros and meal plans are estimates for general planning. Talk to a doctor or registered dietitian
                before changing your diet.
            </p>
        ),
    },
    {
        id: "allergies",
        title: "Allergies",
        content: (
            <div className="flex gap-3 rounded-2xl border border-warning bg-warning-surface p-5 text-warning">
                <TriangleAlertIcon aria-hidden="true" size={22} className="mt-0.5 shrink-0" />
                <p>
                    <strong>Don't rely on this app to keep you safe from an allergen.</strong> The filters can be wrong, so check
                    the label of every product yourself.
                </p>
            </div>
        ),
    },
    {
        id: "meals-and-prices",
        title: "Meals and prices",
        content: (
            <p>
                AI writes the meal ideas, so use your own judgment. Prices are estimates, and your real shopping bill will be
                different.
            </p>
        ),
    },
    {
        id: "no-guarantees",
        title: "No guarantees",
        content: (
            <p>
                The app is free and provided “as is”. It may change, stop working or lose data, and you use it at your own risk.
            </p>
        ),
    },
];

/** /terms-of-use: the limits of the app's estimates. */
export default function TermsOfUsePage() {
    return (
        <LegalDocument
            title="Terms of use"
            lastUpdated={LAST_UPDATED}
            introduction="NutriForkast is a personal portfolio project, not a commercial product. By using it, you accept these terms."
            sections={SECTIONS}
        />
    );
}
