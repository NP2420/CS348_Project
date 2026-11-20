import { Link } from "react-router-dom";

import LegalLayout from "./LegalLayout.js";
import { CONTACT_EMAIL } from "./legal-info.js";

function TermsPage() {
    return (
        <LegalLayout title="Terms of Service">
            <p>
                These terms are the agreement between you and Planner, a task planner run by an
                individual developer as a student project. By creating an account, you agree to
                them. If you don&apos;t agree, please don&apos;t use Planner.
            </p>

            <h2>Who can use Planner</h2>
            <p>
                You must be at least 13 years old, or older if the law where you live sets a higher
                minimum age for using online services without a parent&apos;s permission. You need
                an email address you can receive mail at, because signing up and account notices
                happen by email.
            </p>

            <h2>Your account</h2>
            <p>
                Keep your password private. You&apos;re responsible for what happens in your
                account, so tell us at <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a> if
                you think someone else has used it.
            </p>

            <h2>Your tasks</h2>
            <p>
                What you add to Planner stays yours. You allow Planner to store it and show it to
                you, only so the service can work. How your information is handled is described in
                the <Link to="/privacy">Privacy Policy</Link>.
            </p>

            <h2>Acceptable use</h2>
            <p>Don&apos;t use Planner to:</p>
            <ul>
                <li>break the law or help someone else break it;</li>
                <li>get into accounts, data or systems you aren&apos;t allowed to access;</li>
                <li>overload or disrupt the service, including with automated requests;</li>
                <li>sign up with an email address that isn&apos;t yours.</li>
            </ul>

            <h2>The service is provided as is</h2>
            <p>
                Planner is a student project. It&apos;s provided &quot;as is&quot;, without
                warranties of any kind, and it may change, have downtime or stop. Keep your own copy
                of anything you can&apos;t afford to lose.
            </p>
            <p>
                To the extent the law allows, Planner isn&apos;t liable for indirect or
                consequential losses, or for lost data. Nothing in these terms limits rights you
                have that the law doesn&apos;t allow to be limited.
            </p>

            <h2>Ending your account</h2>
            <p>
                You can stop using Planner at any time and ask for your account to be deleted. We
                may suspend or close accounts that break these terms.
            </p>

            <h2>Changes to these terms</h2>
            <p>
                If these terms change, the date above will change too. For significant changes, we
                will tell you by email or in the app before they take effect, and ask you to accept
                the new version.
            </p>

            <h2>Contact</h2>
            <p>
                Email <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a> with any questions
                about these terms.
            </p>
        </LegalLayout>
    );
}

export default TermsPage;
