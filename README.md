# VotezNow

VotezNow is the planned online voting platform for Cameroon. This repository currently contains the production-oriented foundation only: routes, module boundaries, configuration, contracts, and documentation. No business workflow, payment provider, or external service is implemented yet.

## Stack

- Next.js App Router and TypeScript
- Tailwind CSS
- Firebase Authentication and Firestore (planned)
- Cloudinary, Fapshi, and Resend adapters (planned)

## Getting started

1. Copy `.env.example` to `.env.local` and populate only local development values.
2. Install packages with `npm install`.
3. Run `npm run dev`.

## Core business constraints

- The platform permits exactly one active competition at a time.
- Voting is paid via Mobile Money packages (MTN MoMo and Orange Money).
- An organizer chooses either a fixed subscription or revenue-sharing commercial model.
- Organizers control whether results are live or hidden.
- Events are based on one of five customizable templates.

These rules are documented in `src/lib/constants/business-rules.ts` and should be enforced by server-side use cases and Firestore security rules during implementation.

## Project map

- `src/app`: route tree, layouts, pages, and HTTP handlers.
- `src/features`: domain-oriented UI and use-case boundaries.
- `src/components`: reusable visual building blocks.
- `src/lib`: integrations, server services, shared utilities, and constants.
- `src/types`: shared TypeScript domain contracts.
- `src/hooks` and `src/validations`: client hooks and input schemas.
- `src/config`: application-level configuration and navigation definitions.
- `tests`: unit, integration, and end-to-end test homes.
- `docs`: architecture, business, integration, and operations documentation.

## Status

Scaffold only. Follow `DEVELOPMENT_ROADMAP.md` before enabling external services or implementing workflows.
