import { useMutation } from "@tanstack/react-query";
import { ArrowRightIcon, CalendarDaysIcon, TargetIcon, WalletIcon } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { Link } from "react-router-dom";
import logo from "../../assets/logo.webp";
import { useAuth } from "../../features/auth/context/AuthContext";
import { Footer } from "../../layouts/components/Footer/Footer";
import { Button } from "../../shared/ui/Button/Button";
import { HeroBackground } from "./HeroBackground";
import { HeroCards } from "./HeroCards";

const SIGN_UP_PATH = "/auth/sign-up";
const SIGN_IN_PATH = "/auth/sign-in";

// A link styled like the shared Button: navigation stays a real link.
const linkFocusClassName =
    "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none";
const primaryLinkClassName = `inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-linear-to-r from-primary to-primary-strong px-6 text-base font-medium tracking-wide text-primary-foreground shadow-card transition duration-150 hover:brightness-110 ${linkFocusClassName}`;

type Feature = {
    icon: LucideIcon;
    title: string;
    description: string;
};

const features: Feature[] = [
    {
        icon: TargetIcon,
        title: "Your targets",
        description: "Enter your daily calories and macros, or estimate them from your body measurements.",
    },
    {
        icon: WalletIcon,
        title: "Your budget",
        description: "Set a weekly food budget. Every meal is priced, so you see what the week costs.",
    },
    {
        icon: CalendarDaysIcon,
        title: "A full week",
        description: "Seven days of meals in your day structure, with each day's totals next to your targets.",
    },
];

/** "/" for signed-out visitors: what the app does, and the way in. Signed-in users never see it (GuestRoute). */
export default function LandingPage() {
    const auth = useAuth();
    // On success GuestRoute sees the user and opens the dashboard.
    const { mutate: startDemo, isPending: isStartingDemo, isError: isDemoError } = useMutation({ mutationFn: auth.startDemo });

    return (
        <div className="flex flex-col bg-background text-foreground">
            {/* First screen: exactly the viewport height (taller only on very short screens, so nothing is cut off).
                overflow-clip (not hidden) clips the decorations without creating a scroll container. */}
            <div className="relative isolate flex h-dvh min-h-[36rem] flex-col overflow-clip">
                <HeroBackground />
                <HeroCards />

                <header className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-4 py-4 sm:px-8 sm:py-6">
                    <img src={logo} alt="NutriForkast" className="h-12 w-auto sm:h-16" />
                    <Link
                        to={SIGN_IN_PATH}
                        className={`inline-flex min-h-11 items-center justify-center rounded-xl bg-linear-to-r from-primary to-primary-strong px-6 text-base font-medium tracking-wide text-primary-foreground shadow-card transition duration-200 hover:scale-105 hover:brightness-110 active:scale-100 motion-reduce:hover:scale-100 ${linkFocusClassName}`}
                    >
                        Sign in
                    </Link>
                </header>

                <section
                    aria-labelledby="hero-title"
                    className="mx-auto flex w-full max-w-6xl flex-1 flex-col items-center justify-center gap-6 px-4 pb-16 text-center sm:px-8"
                >
                    {/* Gradient text: transparent fill showing a primary gradient through the letters. */}
                    <h1
                        id="hero-title"
                        className="max-w-3xl bg-linear-to-r from-primary to-primary-strong bg-clip-text pb-1 text-4xl font-bold tracking-tight text-balance text-transparent sm:text-5xl lg:text-6xl"
                    >
                        Turn your macros into a week of meals
                    </h1>
                    <p className="max-w-2xl text-lg text-pretty text-muted-foreground sm:text-xl">
                        Your tracker tells you how much to eat, not what. NutriForkast builds a seven-day plan that fits your
                        daily targets and your weekly food budget.
                    </p>
                    <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
                        <Link to={SIGN_UP_PATH} className={primaryLinkClassName}>
                            Get started
                            <ArrowRightIcon aria-hidden="true" size={18} />
                        </Link>
                        <Button variant="secondary" isLoading={isStartingDemo} onClick={() => startDemo()}>
                            Try the demo
                        </Button>
                    </div>
                    {isDemoError ? (
                        <p role="alert" className="text-sm font-medium text-danger">
                            The demo couldn't start. Please try again in a moment.
                        </p>
                    ) : (
                        <p className="text-sm text-muted-foreground">
                            The demo needs no sign-up. It's a shared account, so don't enter personal details.
                        </p>
                    )}
                </section>
            </div>

            <main id="main-content" className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-8 lg:py-24">
                <section aria-labelledby="features-title" className="flex flex-col gap-8">
                    <h2 id="features-title" className="sr-only">
                        What you get
                    </h2>
                    <ul className="grid grid-cols-1 gap-4 sm:gap-6 md:grid-cols-3">
                        {features.map(({ icon: Icon, title, description }) => (
                            <li key={title} className="flex flex-col gap-3 rounded-2xl bg-surface p-6 shadow-card">
                                <span className="flex size-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
                                    <Icon aria-hidden="true" size={22} strokeWidth={1.75} />
                                </span>
                                <h3 className="text-lg font-bold">{title}</h3>
                                <p className="text-muted-foreground">{description}</p>
                            </li>
                        ))}
                    </ul>
                </section>
            </main>

            <Footer />
        </div>
    );
}
