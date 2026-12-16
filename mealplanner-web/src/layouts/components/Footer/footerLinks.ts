export type FooterLinkItem = {
    to: string;
    label: string;
};

// Legal and information pages. The pages themselves are not built yet; these routes show Not Found until they are.
export const informationLinks: readonly FooterLinkItem[] = [
    { to: "/privacy-policy", label: "Privacy policy" },
    { to: "/terms-of-use", label: "Terms of use" },
    { to: "/accessibility-statement", label: "Accessibility statement" },
];
