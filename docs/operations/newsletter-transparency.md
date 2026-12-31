# Newsletter consent and rollout

These changes are in source code. Migration 084 must be applied to the intended database before deployment. This work did not deploy the site, apply database migrations, or send any email.

## Sending is off by default

`NEWSLETTER_EMAIL_ENABLED` must be exactly `true` to allow any newsletter-related email, including confirmations, admin previews, and welcome messages. Leave it absent or `false` during rollout. Transactional mailers for receipts and registrations are separate.

Before enabling newsletter email, configure the organization's actual `NEWSLETTER_POSTAL_ADDRESS`, existing Gmail credentials, and an explicit HTTPS origin in `NEXT_PUBLIC_APP_URL` or `NEXT_PUBLIC_SITE_URL`. No registration status or postal address is invented by the templates. Verify sender authentication and the mailbox provider's requirements separately; headers alone do not establish deliverability or legal compliance.

## Database rollout

Apply `scripts/db/migrations/084-newsletter-consent-and-access.sql` after migration 081 using the project's normal database deployment process. It runs as one transaction and:

- Removes all legacy policies and anonymous/authenticated grants on newsletter tables. Public archives continue through the existing server query; admin management continues through authorized server actions.
- Restricts newsletter confirmation and unsubscribe functions to the service role. Disables the legacy resubscribe function.
- Adds confirmation requests, consent evidence, and a consent event history.
- Reconciles inconsistent inactive/status values conservatively. Existing contacts are not assumed to have confirmed; their `confirmed_at` remains NULL and they are excluded from broadcasts.
- Clears pending confirmations when a contact unsubscribes or an admin suppresses them.

Do not roll back access controls to restore old clients. Deploy the updated application while newsletter sending remains disabled. If the previous unrestricted policies were live, review actual database grants/access logs and assess whether subscriber data was accessed; this change does not establish whether a breach occurred.

## Subscription behavior

The form requires an unchecked consent checkbox. The server records the versioned wording and request time, and sends only a confirmation request when email is enabled. The generic response does not disclose membership. Confirmation tokens expire in 24 hours and are consumed by an explicit button action; merely opening a link does not activate a subscription. Confirmation does not send a welcome email automatically.

Manual additions and admin reactivation are disabled. People must request and confirm their own subscription. Existing bounced contacts remain suppressed. No bulk reconfirmation email is sent automatically.

The email body links to `/unsubscribe`, which asks for confirmation without login. The `List-Unsubscribe` header points to `/api/newsletter/unsubscribe`, whose POST immediately unsubscribes without a session or redirect. Unsubscribe is repeatable and returns no subscriber email/name. Historic unsubscribe tokens cannot reactivate subscriptions. Rejoining requires a fresh signup and confirmation.

Newsletter unsubscribe does not stop receipts or registration correspondence. An SMTP operation already in progress cannot be recalled; the public confirmation states this limitation.

## Delivery limits

Campaign claims are atomic. Only drafts can be sent or edited. The dispatcher rechecks confirmation and suppression before each message, requires a stored unsubscribe token, and counts SMTP acceptance rather than inbox delivery. Campaign HTML is sanitized at save/send time and when displaying legacy public archives.

The synchronous dispatcher rejects audiences larger than 50 confirmed contacts instead of silently truncating them. It has no durable queue, automatic bounce/complaint webhook, or safe automatic retry ledger. A failed or interrupted request may leave a campaign in `sending`; investigate SMTP activity before any manual recovery. Never blindly reset it to draft. Add a durable queue and per-recipient delivery ledger before larger broadcasts. Never interpret `sent` as delivery to every inbox; inspect the accepted and failed counts.

## Transparency and retention

The fabricated supporter count, absolute financial-transparency language, registered-nonprofit email claim, and compliance badge were removed from the reviewed newsletter surfaces. Newsletter privacy information now describes actual stored fields, providers, confirmation, and opt-out behavior. The page explicitly says it is not yet a complete privacy policy for other site services.

A fixed retention schedule still needs an organizational decision. The current implementation retains inactive subscriptions and their consent history until deletion; pending requests expire after 24 hours and are purged when further signup requests are processed. Deleting a subscriber also deletes its consent events. Rate-limit records and administrative audit records are separate and must be considered when fulfilling a data request. The code does not certify legal compliance.

## Verification status and future checks

Source and diff review only. No test suites, lint, typecheck, build, live database checks, browser audit, or email delivery were run for this change, following the repository's opt-in verification rule and the instruction not to send emails.

Before release, explicitly authorize offline verification using an isolated database and a mocked SMTP transport. Cover anonymous/authenticated database access denial, direct mailer exposure, absent consent, request failure, expired/replayed confirmation, simultaneous confirmation and unsubscribe, admin suppression with a pending confirmation, legacy/unconfirmed/bounced recipient exclusion, atomic campaign claims, and partial SMTP failure. Verify that disabling sending prevents every newsletter email path. Real delivery checks require separate authorization.

### Public UI: newsletter signup, confirmation, unsubscribe, privacy

- [x] Labeled controls, native checkbox, status/error announcements, 44px minimum action targets, and scoped high/inverted/forced-color styles implemented.
- [ ] All accessibility standards verified in a browser.
- [ ] Contrast modes and 200% text scaling verified.
- [ ] Keyboard navigation verified.
- [ ] Screen reader tested.
