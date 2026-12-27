import { PRIVACY_POLICY_PATH, TERMS_OF_USE_PATH } from "../../../pages/legal/legalDetails";

export type FooterLinkItem = {
    to: string;
    label: string;
};

export const informationLinks: readonly FooterLinkItem[] = [
    { to: PRIVACY_POLICY_PATH, label: "Privacy policy" },
    { to: TERMS_OF_USE_PATH, label: "Terms of use" },
];
