# VotezNow Development Roadmap

## Phase 0 — Foundation (complete)

- Establish App Router project layout, TypeScript, Tailwind, environment contract, and documentation.
- Define integration boundaries without configuring live providers.

## Phase 1 — Identity and governance

- Configure Firebase projects, Authentication providers, Admin SDK, and Firestore security rules.
- Implement roles: voter, contestant, organizer, super admin.
- Enforce the single-active-competition invariant server-side.

## Phase 2 — Event operations

- Build the five event templates and customization workflow.
- Add event, contestant, category, media, and moderation management.
- Implement result visibility controls.

## Phase 3 — Voting and money

- Integrate and verify Fapshi payment webhooks before crediting paid votes.
- Add organizer subscriptions, revenue-sharing calculations, commission ledger, and reconciliation.

## Phase 4 — Experience and communication

- Build public discovery, voting journey, leaderboard, organizer, contestant, and administration dashboards.
- Add Resend-based transactional notifications and in-app notifications.

## Phase 5 — Assurance and launch

- Add Firestore rules tests, unit/integration/end-to-end coverage, monitoring, backups, legal content, accessibility, and load testing.
- Perform a staged launch with financial and audit review.
