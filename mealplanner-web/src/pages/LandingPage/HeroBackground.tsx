/*
 * Full-screen decorative background behind the landing hero, drawn on a 1440×900 canvas and
 * scaled to cover the screen (preserveAspectRatio "slice"). Colors are theme classes (fill-primary,
 * ...), so it follows light and dark mode. The center column stays empty for the text. The preview
 * cards are real dashboard tiles on top of it (HeroCards), not part of this drawing.
 *
 * Gradient and pattern ids are fixed: the landing page renders this once.
 */

import {
    AppleIcon,
    CarrotIcon,
    DrumstickIcon,
    EggIcon,
    FishIcon,
    SaladIcon,
    WheatIcon,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

type FloatingIcon = {
    icon: LucideIcon;
    /** Top-left corner on the 1440×900 canvas, clear of the text column. */
    x: number;
    y: number;
    rotationDegrees: number;
};

const FLOATING_ICON_SIZE = 40;
const FLOAT_DELAY_STEP_SECONDS = 0.8;

const FLOATING_ICONS: FloatingIcon[] = [
    { icon: AppleIcon, x: 440, y: 150, rotationDegrees: -12 },
    { icon: CarrotIcon, x: 1000, y: 140, rotationDegrees: 14 },
    { icon: WheatIcon, x: 1260, y: 300, rotationDegrees: 8 },
    { icon: EggIcon, x: 1350, y: 440, rotationDegrees: -10 },
    { icon: FishIcon, x: 60, y: 440, rotationDegrees: 12 },
    { icon: SaladIcon, x: 1000, y: 700, rotationDegrees: -6 },
    { icon: DrumstickIcon, x: 1230, y: 760, rotationDegrees: -14 },
];

/**
 * Faint food icons drifting up and down, each a little out of step with the others.
 * The rotation sits on an outer group (an SVG attribute), the float on an inner one (a CSS
 * transform), because a CSS transform on the same element would replace the rotation.
 */
function FloatingIcons() {
    return FLOATING_ICONS.map(({ icon: Icon, x, y, rotationDegrees }, index) => {
        const centerX = x + FLOATING_ICON_SIZE / 2;
        const centerY = y + FLOATING_ICON_SIZE / 2;
        return (
            <g key={`${x}-${y}`} transform={`rotate(${rotationDegrees} ${centerX} ${centerY})`}>
                <g
                    className="animate-float motion-reduce:animate-none"
                    style={{ animationDelay: `${index * FLOAT_DELAY_STEP_SECONDS}s` }}
                >
                    <Icon x={x} y={y} size={FLOATING_ICON_SIZE} strokeWidth={1} className="text-primary/30" />
                </g>
            </g>
        );
    });
}

export function HeroBackground() {
    return (
        <svg
            aria-hidden="true"
            focusable="false"
            viewBox="0 0 1440 900"
            preserveAspectRatio="xMidYMid slice"
            className="pointer-events-none absolute inset-0 -z-10 size-full"
        >
            <defs>
                <radialGradient id="hero-bg-glow">
                    <stop offset="0%" style={{ stopColor: "var(--color-primary)" }} stopOpacity={0.22} />
                    <stop offset="100%" style={{ stopColor: "var(--color-primary)" }} stopOpacity={0} />
                </radialGradient>
                {/* Mask: dots fully visible in the middle, fading out toward the edges */}
                <radialGradient id="hero-bg-fade">
                    <stop offset="15%" stopColor="white" />
                    <stop offset="75%" stopColor="black" />
                </radialGradient>
                <mask id="hero-bg-dots-mask">
                    <rect width={1440} height={900} fill="url(#hero-bg-fade)" />
                </mask>
                <pattern id="hero-bg-dots" width={24} height={24} patternUnits="userSpaceOnUse">
                    <circle cx={2} cy={2} r={1.3} className="fill-primary/30" />
                </pattern>
            </defs>

            {/* Soft light in the bottom-left corner */}
            <circle cx={120} cy={820} r={360} fill="url(#hero-bg-glow)" />

            <rect width={1440} height={900} fill="url(#hero-bg-dots)" mask="url(#hero-bg-dots-mask)" />

            {/* Layered waves along the bottom */}
            <path d="M0 720 C 240 660 480 780 720 730 C 960 680 1200 760 1440 700 L1440 900 L0 900 Z" className="fill-primary/[0.06]" />
            <path d="M0 790 C 260 740 520 840 760 800 C 1000 760 1220 830 1440 780 L1440 900 L0 900 Z" className="fill-primary/[0.09]" />
            <path d="M0 850 C 300 820 600 880 900 850 C 1140 826 1300 870 1440 845 L1440 900 L0 900 Z" className="fill-primary/[0.12]" />

            <FloatingIcons />
        </svg>
    );
}
