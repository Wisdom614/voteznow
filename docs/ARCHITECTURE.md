# Architecture

The App Router owns request entry points. Route groups separate public, authentication, organizer, contestant, and administrator experiences without changing URLs. Feature modules own domain presentation and use cases; `lib/services` will coordinate server-only workflows; provider adapters in `lib/firebase`, `lib/fapshi`, `lib/cloudinary`, and `lib/resend` isolate third-party APIs.

Critical writes—competition activation, paid-vote fulfillment, subscriptions, and commissions—must be transactional, idempotent, authorized, and auditable.
