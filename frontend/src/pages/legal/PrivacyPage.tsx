import { Link } from "react-router-dom";

import LegalLayout from "./LegalLayout.js";
import { CONTACT_EMAIL } from "./legal-info.js";

// Each statement here must match what the code does; see docs/legal.md before changing either.
function PrivacyPage() {
    const contact = <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>;

    return (
        <LegalLayout title="Privacy Policy">
            <p>
                This policy explains what information Planner collects, why, and what you can do
                about it. Planner is a task planner run by an individual developer as a student
                project, who is responsible for your information. You can reach them at {contact}.
            </p>

            <h2>What Planner collects</h2>
            <ul>
                <li>
                    <strong>Account details:</strong> your name, email address, time zone setting,
                    and your password in hashed form (the password itself is never stored). Also
                    which version of the <Link to="/terms">Terms of Service</Link> you agreed to,
                    and when.
                </li>
                <li>
                    <strong>What you add:</strong> your tasks (titles, notes, priority, time
                    estimates, due dates and status) and categories.
                </li>
                <li>
                    <strong>Sign-in sessions:</strong> a random token in a cookie on your device,
                    stored on the server only in hashed form, with when it expires.
                </li>
                <li>
                    <strong>IP address:</strong> used to limit repeated requests, such as password
                    guessing or sending too many emails. It&apos;s held in memory for up to an hour,
                    and written to the server log only when a limit is reached.
                </li>
                <li>
                    <strong>Server logs:</strong> which parts of the service were requested, when,
                    and whether they succeeded, used to keep it running and fix problems.
                </li>
            </ul>

            <h2>Why it&apos;s used</h2>
            <ul>
                <li>
                    <strong>To provide Planner:</strong> creating your account, signing you in,
                    storing and showing your tasks, and sending the emails your account needs, like
                    sign-up and password reset links. If you&apos;re in the EU or UK, the legal
                    basis is that this is necessary to provide the service you signed up for.
                </li>
                <li>
                    <strong>To keep it secure:</strong> limiting abuse and investigating problems.
                    The legal basis is the legitimate interest in keeping accounts and the service
                    safe.
                </li>
            </ul>
            <p>
                Planner doesn&apos;t sell your information, show ads, use analytics or tracking
                tools, or build profiles of you. Your name and email are needed to create an
                account; everything else you add is up to you.
            </p>

            <h2>Who receives it</h2>
            <p>
                Only the service providers that run Planner: the hosting provider, which stores the
                database and runs the server, and the email provider (Resend), which receives your
                address and the account emails sent to you. They may only use it to provide their
                service. When you choose a password, the first 5 characters of a one-way hash of it
                are sent to the Have I Been Pwned service to check that it hasn&apos;t appeared in a
                known data breach; your password and anything that identifies you are never sent.
                Information is also disclosed if the law requires it. Planner&apos;s servers may be
                outside your country, including in the United States.
            </p>

            <h2>Cookies</h2>
            <p>
                Planner sets one cookie, <code>sid</code>, when you sign in. It keeps you signed in,
                can&apos;t be read by scripts on the page, and lasts 7 days or until you sign out.
                Because it&apos;s strictly necessary for the service, there&apos;s no cookie banner.
                There are no other cookies, and no third-party cookies or trackers.
            </p>
            <p>
                Planner doesn&apos;t track you across other websites, so it treats every browser the
                same, whether or not it sends a &quot;Do Not Track&quot; signal.
            </p>

            <h2>How long it&apos;s kept</h2>
            <ul>
                <li>Your account and tasks: until the account is deleted.</li>
                <li>
                    Sign-ups that are never finished: deleted 7 days after starting, once no link is
                    still valid.
                </li>
                <li>
                    Links in emails: sign-up links expire after 24 hours and password reset links
                    after 30 minutes. Both are then deleted.
                </li>
                <li>
                    Sign-in sessions: they expire after 7 days or when you sign out, and their
                    records are deleted 30 days after expiring.
                </li>
                <li>Server logs: kept only for a limited time set by the hosting provider.</li>
            </ul>

            <h2>Your rights</h2>
            <p>
                Email {contact} to get a copy of your information, correct your name or email
                address, or delete your account. Deleting it permanently removes your account,
                tasks, categories and sessions. You&apos;ll get a reply within 30 days.
            </p>
            <p>
                If you&apos;re in the EU or UK, you also have the right to restrict or object to how
                your information is used, and to complain to your local data protection authority.
            </p>

            <h2>Children</h2>
            <p>
                Planner isn&apos;t meant for children under 13 (or the higher minimum age where they
                live). If Planner learns an account belongs to a child under that age, the account
                is deleted.
            </p>

            <h2>Security</h2>
            <p>
                Passwords are hashed with Argon2, and session tokens and email links are stored only
                as hashes, so a copy of the database wouldn&apos;t reveal them. The sign-in cookie
                is only sent over encrypted (HTTPS) connections.
            </p>

            <h2>Changes to this policy</h2>
            <p>
                If this policy changes, the date above will change too. For significant changes,
                you&apos;ll be told by email or in the app before they take effect.
            </p>
        </LegalLayout>
    );
}

export default PrivacyPage;
