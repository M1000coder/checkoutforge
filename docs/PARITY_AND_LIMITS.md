# CheckoutForge — Parity & Limits

CheckoutForge deliberately recreates the *workflow and interface ideas* of hosted platforms in its category, as an original, local-first simulator. This document states honestly where parity ends. Nothing here is affiliated with, endorsed by, or copied from any hosted provider; no third-party names, logos or assets are used in the product.

## Capability comparison

| Capability | CheckoutForge (this repo) | Hosted platform with a real backend |
|---|---|---|
| Hosted checkout / payment form | Simulated form with test cards | PCI-compliant hosted fields, wallets, local payment methods |
| Card processing | Deterministic local outcomes | Real authorisation via card networks and banks |
| 3-D Secure | Approve/reject dialog | Real issuer authentication, liability shift |
| Refunds / captures / voids | Local status transitions | Real money movement and settlement |
| Subscriptions & invoicing | Local lifecycle rehearsal | Dunning, proration, tax engines, emailed invoices |
| Webhooks | Generated payloads, never delivered | Signed, retried delivery to your server |
| Fraud / risk / disputes | Not modelled | Radar-style scoring, chargeback handling |
| Payouts, reporting, compliance | Modelled fee math only | Bank payouts, PCI DSS, KYC/AML, tax reporting |

| Coupons | Yes — custom codes, min spend, max uses, expiry | Yes, plus stacking rules and reporting |
| Disputes / chargebacks | Rehearsed — held funds, win/lose, fee model | Real network process, evidence deadlines |
| Saved payment methods | Token-shaped (brand + last 4), PAN never stored | Vaulted cards, wallets, network tokens |
| Partial capture | Yes | Yes |
| Risk / fraud rules | Local rules + score (amount, domain, velocity) | Network-wide ML scoring |
| Multi-currency | Display conversion, rehearsal rates | Real FX, settlement currencies |
| Idempotency | Rehearsed replay/conflict semantics | Enforced server-side per account |

| Ledger / reconciliation | Yes (v3) — balanced entries, net payable, CSV export | Yes, with real payouts and bank reconciliation |
| Subscription billing + dunning | Yes (v3) — cycles, retries, cancellation, proration | Yes, with real charging and smart retries |
| Webhook signatures | Yes (v3) — real HMAC-SHA256 locally, verify + replay age | Yes, delivered over HTTPS with retries |

## Honest limits

- No real payment can or should happen here. A static page has no PCI-compliant card handling, no bank connection and no way to move money. Never type a real card number into this simulator.
- Test-card outcomes are deterministic rules in the page, not bank decisions; real declines have many more causes and codes.
- Fees (2.9% + €0.30), tax and shipping are rehearsal models, not quotes, tax advice or accounting records.
- Webhook payloads are illustrative shapes, not a provider's exact schema, and they are never signed or delivered.
- All data stays in one browser's localStorage (brand + last 4 only). Clearing site data deletes it; Export is your backup.

## What a real backend would add

- Authenticated multi-user accounts, teams, roles and audit trails
- Server-side execution with queues, retries, scheduling and webhooks that fire while you are offline
- Encrypted secret storage and least-privilege credential handling
- Durable, backed-up, synchronised data instead of one browser profile
- Observability: real logs, metrics, alerting and status pages
- Compliance surface appropriate to the domain (payments, privacy, security certifications)

## When this tool is the right choice

- Learning or teaching the workflow before committing to a hosted platform
- Prototyping screens, states and error handling with zero setup and zero cost
- Rehearsing failure modes safely, offline, with deterministic outcomes
- A starting point to fork: the single file is easy to read, restyle and extend

## When it is not

- Anything involving real users, real money, real traffic, real secrets or real uptime requirements. Use a properly operated hosted service or build a real backend for those.
