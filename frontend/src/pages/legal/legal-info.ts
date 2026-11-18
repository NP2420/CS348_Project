import { TERMS_VERSION } from "shared";

// Shown in the Terms and Privacy Policy. Replace the placeholder address before real users sign
// up; see docs/legal.md.
export const CONTACT_EMAIL = "privacy@example.com";

export const LAST_UPDATED = new Date(`${TERMS_VERSION}T00:00:00Z`).toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
    timeZone: "UTC",
});
