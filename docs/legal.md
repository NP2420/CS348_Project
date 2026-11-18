# Terms, privacy and age rules

What the law and court decisions expect from sign-up, and how Planner meets it. This is research
for a student project, not legal advice: have a lawyer review the Terms and Privacy Policy before
real users sign up.

The pages themselves are `frontend/src/pages/legal/`. Their contact details live in
`frontend/src/pages/legal/legal-info.ts`.

## Agreeing to the Terms (clickwrap)

US courts enforce online terms when two things are true: the site gave **reasonably conspicuous
notice** of the terms, and the user took an action that **unambiguously shows assent**, such as
ticking a box or pressing a button ([Hunton][hunton], [Kilpatrick Townsend][kh]). A "clickwrap"
(an explicit checkbox or "I agree") is the strongest form. Terms that are only linked from a
footer ("browsewrap") are often not enforced ([Proskauer][proskauer]).

What courts have looked at:

- The link must stand out from the surrounding text. In _Tejon v. Zeus Networks_ (11th Cir. 2026)
  the terms weren't binding because the link wasn't conspicuous; courts point to placement, font
  size and missing acknowledgment ([Sheppard][sheppard]).
- The screen should be uncluttered, with the checkbox and its links right next to the button
  ([Arnold & Porter][ap]).
- Wording should leave no doubt that ticking the box means agreeing. _Wu v. Uber_ (N.Y. 2024)
  upheld a checkbox with bold "By checking the box, I have reviewed and agree to the Terms of
  Use" and an underlined blue link ([Technology & Marketing Law Blog][wu]).
- A checkbox that looks like every other field in a long form didn't count ([Mondaq][mondaq]).

**What Planner does:** an unticked, required checkbox directly above the sign-up button, reading
"I agree to the Terms of Service and have read the Privacy Policy", with both titles as underlined
links. The server stores which version was accepted and when (`users.terms_version`,
`users.terms_accepted_at`). The version is chosen by the server (`TERMS_VERSION` in `shared`), not
sent by the browser, so the record can't be forged. Old versions stay in git history, so the text
behind any recorded version can be recovered.

## The Privacy Policy is notice, not agreement

Under the GDPR, a privacy policy ("privacy notice") tells people what happens to their data; it
isn't a contract they sign. Account data is processed because it's needed to provide the service
the user asked for (contract, Article 6(1)(b)), not because of consent, so no consent checkbox is
needed for it ([Complianz][complianz]). That's why the checkbox says "agree to the Terms" but only
"have read the Privacy Policy". Where consent _is_ the basis (for example marketing emails or
analytics cookies), it must be a separate, unticked choice; pre-ticked boxes aren't valid consent
([White & Case on _Planet49_][planet49]).

The notice has to be available **at the moment data is collected**, before the form is submitted
([Legiscope][legiscope]), so the sign-up form links to it.

### What it must contain

GDPR Article 13 (for people in the EU/UK) lists the items: who runs the service and how to contact
them, what data and why, the legal basis, who receives it, how long it's kept, transfers outside
the EU, the user's rights (access, correction, deletion, portability, objection, complaint to a
data protection authority) and whether providing data is required ([Legiscope][legiscope13]).

California's CalOPPA applies to any commercial site that collects personal information from
California residents. It requires the policy to be posted conspicuously (a link containing the
word "Privacy" on the home page), to list the categories of data and who it's shared with, to
explain how users can review and change their data, how they're told about changes, its effective
date, and how the site responds to browser "Do Not Track" signals and whether third parties track
users ([CookieYes][caloppa], [IAPP][iapp]). The California Attorney General also recommends a link
on every page that collects personal information.

**What Planner does:** the policy covers each item above, based on what the code actually does
(a policy that misdescribes the app is itself a problem). The signed-out pages, including the log
in page that acts as the home page, link to both documents.

## Minimum age

COPPA (US, children under 13) applies to sites **directed to children**, or to general-audience
sites that have **actual knowledge** they are collecting data from a child. Having some young users
doesn't by itself make a site subject to it ([ZwillGen][zwillgen]). A general-audience site isn't
required to screen ages, but if it does, the FTC wants a **neutral age screen**: let people enter
their birth month and year freely, don't default to an adult age, and don't hint at the "right"
answer ([Sourcepoint][sourcepoint], quoting the FTC FAQ).

A "I'm 13 or older" checkbox isn't neutral: it tells a child exactly what to tick. So Planner,
a general-audience tool, doesn't add an age box. Instead the Terms set the minimum age (13, or
higher if the user's country requires it; under the GDPR member states set it between 13 and 16),
and the Privacy Policy says accounts found to belong to a child under 13 are deleted. Adding a real
neutral age screen (birth month and year) would be the next step if the app ever drew young users.

## Breached-password check

Choosing a password sends the first 5 characters of its SHA-1 hash to Have I Been Pwned's
Pwned Passwords API, which returns every breached hash starting with them (k-anonymity), so
neither the password nor its full hash leaves the server. NIST's password standard (SP 800-63B)
requires that a new or changed password be compared against a blocklist of commonly used,
expected or compromised passwords ([Have I Been Pwned][hibp-nist]). The request comes from the
server, so the service doesn't see the user's IP address either. The Privacy Policy mentions the
check under "Who receives it".

## Cookies

The EU ePrivacy rules require consent before storing anything on a user's device, except what's
**strictly necessary** for a service the user asked for, such as a login session cookie
([pii.ai][pii]). Exempt cookies still have to be disclosed ([Consently][consently]).

Planner sets one cookie: the httpOnly session cookie after sign-in. It's strictly necessary, so
there's no cookie banner; the Privacy Policy describes it. One nuance: regulators have said a
session cookie is necessary but a long-lived "keep me signed in" cookie arguably goes beyond that
([Passiro][passiro]). Planner's session lasts 7 days by default (`SESSION_TTL_MS`). If the app is
aimed at EU users, consider a shorter session or an opt-in "keep me signed in" box.

Adding analytics, ads or any third-party script would need a consent banner first.

## Before real users sign up

- Fill in the operator name and contact email in `legal-info.ts`.
- Have a lawyer review both documents, add governing law and dispute terms, and confirm the
  minimum age for the countries you serve.
- Set a log retention period on the host and state it in the Privacy Policy.
- Add the items in [future plans](future-plans.md): a delete-account button, data export, and
  asking existing users to accept new Terms versions.

[hibp-nist]: https://haveibeenpwned.com/NIST
[hunton]: https://hunton.com/privacy-and-information-security-law/its-a-wrap-the-latest-from-the-ninth-circuit-on-sign-in-wrap-agreements
[kh]: https://ktslaw.com/blog/classaction/2026/7/california-federal-court-rules-that-clicking
[proskauer]: https://www.proskauer.com/blog/online-contract-formation-turns-on-design-and-context-lessons-from-recent-circuit-court-decisions
[sheppard]: https://www.sheppard.com/insights/articles/11th-circ-ruling-reflects-shift-in-digital-consent-frameworks
[ap]: https://www.arnoldporter.com/en/perspectives/publications/2021/03/survey-of-enforceability-of-consumer
[wu]: https://tagteam.harvard.edu/hub_feeds/3626/feed_items/12848767
[mondaq]: https://www.mondaq.com/unitedstates/franchising/1685228/are-your-electronic-agreements-enforceable
[complianz]: https://complianz.io/?p=63229
[planet49]: https://whitecase.com/insight-alert/cjeu-pre-ticked-checkboxes-cookies-are-invalid
[legiscope]: https://www.legiscope.com/blog/gdpr-information-notices.html
[legiscope13]: https://mta-sts.legiscope.com/blog/gdpr-article-13-information-collected.html
[caloppa]: https://www.cookieyes.com/blog/caloppa/
[iapp]: https://iapp.org/news/a/unpacking-the-california-ags-guide-on-caloppa
[zwillgen]: https://www.zwillgen.com/?p=11274
[sourcepoint]: https://sourcepoint.com/blog/ftc-coppa-age-verification-uk-ico-reddit-childrens-privacy-fine/
[pii]: https://www.pii.ai/glossary/strictly-necessary-cookies
[consently]: https://consently.net/blog/essential-vs-non-essential-cookies
[passiro]: https://passiro.com/cookie-compliance/cookie-consent/when-required
