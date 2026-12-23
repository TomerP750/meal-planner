import { NavLink } from "react-router-dom";
import { navLinks } from "../Navbar/navLinks";
import { informationLinks, type FooterLinkItem } from "./footerLinks";
import logo from "../../../assets/logo.webp";

// The footer is deep green in both themes (no theme token for it), so its text colors are fixed emerald shades.
const footerLinkClassName =
    "rounded text-sm text-emerald-100/80 transition-colors hover:text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-lime-300 motion-reduce:transition-none";

type FooterLinkColumnProps = {
    title: string;
    links: readonly FooterLinkItem[];
};

function FooterLinkColumn({ title, links }: FooterLinkColumnProps) {
    return (
        <nav aria-label={title}>
            <h2 className="text-sm font-semibold tracking-wide text-white">{title}</h2>
            <ul className="mt-4 space-y-3">
                {links.map(({ to, label }) => (
                    <li key={to}>
                        <NavLink to={to} className={footerLinkClassName}>
                            {label}
                        </NavLink>
                    </li>
                ))}
            </ul>
        </nav>
    );
}

export function Footer() {
    const currentYear = new Date().getFullYear();

    return (
        <footer className="bg-emerald-950 text-emerald-100">
            <div className="mx-auto max-w-8xl px-4 pt-12 pb-8 sm:px-8 lg:px-12">
                <div className="grid gap-10 md:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
                    <div className="max-w-md">
                        <NavLink
                            to="/"
                            className="inline-block rounded focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-lime-300"
                        >
                            {/* The logo is green; brightness-0 + invert turns it white on the dark footer. */}
                            <img src={logo} alt="NutriForkast home" className="h-14 w-auto brightness-0 invert" />
                        </NavLink>
                        <p className="mt-4 text-sm leading-relaxed text-emerald-100/80">
                            Weekly meal plans built around your targets and your food budget.
                        </p>
                        <p className="mt-4 text-xs leading-relaxed text-emerald-100/60">
                            For project purposes only. NutriForkast does not provide medical or nutritional advice. Talk to a
                            doctor or registered dietitian before changing your diet.
                        </p>
                    </div>

                    <div className="grid grid-cols-2 gap-8">
                        <FooterLinkColumn title="Navigate" links={navLinks} />
                        <FooterLinkColumn title="Information" links={informationLinks} />
                    </div>
                </div>

                <hr className="mt-10 border-emerald-100/15" />

                <p className="pt-6 text-center text-xs text-emerald-100/60">© {currentYear} NutriForkast. All rights reserved.</p>
            </div>
        </footer>
    );
}
