import { NavLink } from "react-router-dom";
import { navLinks } from "./navLinks";
import { AccountMenu } from "./AccountMenu";
import logo from "../../../assets/logo.webp";

const navLinkClassName =
    "relative inline-flex items-center gap-2 text-base tracking-wide text-foreground transition-colors duration-200 hover:text-primary-strong focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary-strong after:absolute after:-bottom-2 after:left-0 after:h-0.5 after:w-full after:origin-center after:bg-primary-strong after:transition-transform after:duration-300 after:ease-out after:content-[''] hover:after:scale-x-100 focus-visible:after:scale-x-100 motion-reduce:transition-none motion-reduce:after:transition-none";

export function Navbar() {
    return (
        <nav
            aria-label="Main navigation"
            className="relative border-t-4 border-t-primary border-b border-b-border/10 bg-background text-foreground"
        >
            <div className="mx-auto flex min-h-20 max-w-8xl items-center justify-between gap-4 px-4 py-3 sm:min-h-24 sm:gap-6 sm:px-8 sm:py-5 lg:grid lg:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] lg:px-12">
                <NavLink to={"/"} className="shrink-0 lg:justify-self-start">
                    <img src={logo} alt="NutriForkast home" className="h-12 w-auto sm:h-20" />
                </NavLink>

                <ul className="hidden items-center gap-6 lg:flex xl:gap-8">
                    {navLinks.map(({ to, label, icon: Icon }) => (
                        <li key={to}>
                            <NavLink
                                to={to}
                                className={({ isActive }) =>
                                    `${navLinkClassName} ${isActive ? "font-semibold text-primary-strong after:scale-x-100" : "after:scale-x-0"}`
                                }
                            >
                                <Icon aria-hidden="true" className="shrink-0 text-primary" size={20} strokeWidth={1.5} />
                                {label}
                            </NavLink>
                        </li>
                    ))}
                </ul>

                {/* Below lg, BottomNav opens the account screen instead. */}
                <div className="hidden lg:block lg:justify-self-end">
                    <AccountMenu />
                </div>
            </div>
        </nav>
    );
}
