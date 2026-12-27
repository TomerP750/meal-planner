import { Link } from "react-router-dom";
import { LegalDocument, type LegalSection } from "./LegalDocument";
import { LEGAL_CONTACT_EMAIL } from "./legalDetails";

const LAST_UPDATED = "December 27, 2026";

const SECTIONS: readonly LegalSection[] = [
    {
        id: "what-is-stored",
        title: "What is stored",
        content: (
            <>
                <ul>
                    <li>Your name, email and a hashed password</li>
                    <li>Your body measurements, targets, budget and food preferences</li>
                    <li>Your meal plans and meal ratings</li>
                </ul>
                <p>This data is used only to run the app and plan your meals. It is never sold or used for ads.</p>
            </>
        ),
    },
    {
        id: "who-else-gets-data",
        title: "Who else gets data",
        content: (
            <p>
                OpenAI writes the meal ideas. It gets your targets, budget, diet type and food and meal preferences, but never
                your name, email or body measurements. The app also runs on hosting providers, and its font loads from Google,
                which sees your IP address.
            </p>
        ),
    },
    {
        id: "cookies",
        title: "Cookies",
        content: <p>One cookie keeps you signed in. There are no analytics or advertising cookies.</p>,
    },
    {
        id: "your-data",
        title: "Changing or deleting your data",
        content: (
            <p>
                You can edit your details in <Link to="/settings">Settings</Link>. To delete your account and its data, write to{" "}
                <a href={`mailto:${LEGAL_CONTACT_EMAIL}`}>{LEGAL_CONTACT_EMAIL}</a>.
            </p>
        ),
    },
];

/** /privacy-policy: must stay true to what the API stores and sends (Prisma schema, meal-plan.prompts.ts, auth cookie). */
export default function PrivacyPolicyPage() {
    return (
        <LegalDocument
            title="Privacy policy"
            lastUpdated={LAST_UPDATED}
            introduction="NutriForkast is a personal portfolio project, not a commercial product. This is what it does with the details you enter."
            sections={SECTIONS}
        />
    );
}
