# CheckoutForge

![CheckoutForge hero](assets/hero.png)

<p align="center"><img src="assets/logo.png" width="96" alt="CheckoutForge logo"></p>

**Free · MIT · one HTML file · zero network calls · works offline**

**CheckoutForge** is a local payment-flow simulator (no real payments, ever). Rehearse an entire commerce checkout locally: catalogue, cart, promo codes, tax and shipping, test-card payments, authorise/capture, refunds, subscriptions, invoices and webhook payloads — with zero network calls and zero real money.

> **Local-first & private by design.** One standalone `index.html`, no build step, no account, no analytics, no network requests. Your data never leaves your browser unless you export it yourself.

## What's new in v2 — Pro tools

The gaps people hit first in payment simulators are now rehearsed end to end:

- **Coupon manager** — create your own codes with % off, minimum spend, max uses and expiry; invalid/expired/exhausted coupons are rejected at apply time and usage is counted on successful payment.
- **Dispute / chargeback rehearsal** — open a dispute on a succeeded payment, watch funds move to "held", then win (funds released) or lose (amount + modelled €15 fee debited), with matching webhook events.
- **Saved payment methods, token-shaped** — brand + last 4 + expiry only; the full number is Luhn-validated then discarded, never stored.
- **Partial capture** — capture less than the authorised amount; the remainder is released, fees recompute.
- **Risk rules** — amount threshold, blocked email domains, failure velocity and micro-amount card-testing patterns produce a 0–100 score with allow / review / block.
- **Multi-currency display** (EUR/USD/GBP/CHF/JPY rehearsal rates) and a **downloadable receipt** per transaction.
- **Idempotency lab** — same key + same amount replays safely, same key + different amount conflicts, exactly like a real payments API.

## What's new in v3 — Ledger & billing engine

- **Balanced ledger & reconciliation** — every captured charge, modelled fee, refund, dispute hold, dispute loss and dispute fee is an entry; the ledger proves it balances and shows the simulated net payable. Downloadable as CSV. The headline "net" stat now includes dispute holds/losses (it previously ignored them).
- **Per-line pricing engine** — promo and tax are allocated per line with largest-remainder rounding, so lines always sum to the total. New options: tax-inclusive prices (tax extracted) and tax on shipping. Tax/shipping settings persist.
- **Subscription billing cycles with dunning** — advance a cycle: success bills and moves the date one calendar month (month-end clamped); failure moves the subscription to `past_due` with retries after 1/3/7 days, and a fourth failure cancels it. Invoices and webhook events are generated each cycle.
- **Plan-change proration** — credit for the unused old plan, charge for the new plan, net due/credit.
- **Signed webhook rehearsal** — HMAC-SHA256 over `timestamp.payload` via WebCrypto, canonical (sorted-key) JSON, signature verification with replay-age warning, and the modelled exponential-backoff retry schedule. Use a throwaway test secret; it never leaves the page.
- **Local payment links** — encode the cart into a `#pay=…` URL fragment (fragments are never sent to servers) and load it back, here or via the paste box.
- **Pay with a saved method** — arm a token-shaped saved method and check out with empty card fields; test outcomes still follow the last 4 digits.
- **Risk rules enforced at checkout** — `block` stops the payment before any charge, `review` asks for confirmation. Coupons are re-validated at payment time and usage is counted exactly once in the payment flow (the old timer-based counting could miss or double-count). Capture/refund now keep the invoice in sync, disputes cannot exceed the undisputed remainder, invoice numbers never repeat, and import is sanitised — coupons, disputes, saved methods, idempotency keys and settings survive an export/import round-trip (they were previously dropped, which could break the Pro tools), and any full card number in an import file is stripped.

## Quick start

1. Download or clone this repository.
2. Open `index.html` in any modern browser — double-clicking the file works (`file://`), or serve the folder with any static host.
3. That's it. Sample data is seeded on first launch so you can explore immediately; delete it and make it yours.

Optional local server (nicer URLs, same app):

```bash
python3 -m http.server 8000
# then open http://localhost:8000
```

## Features

- Product catalogue with search, category filter, add/delete products and recurring (monthly) plans
- Cart with quantities, promo codes (`WELCOME10`, `FREESHIP`, `STUDENT20`), configurable tax rate and shipping, live totals
- Checkout form with card formatting, Luhn checksum, expiry validation and brand detection — only brand + last 4 digits are ever stored
- Test-card outcomes: success, declined, insufficient funds, expired, wrong CVC, and a simulated 3-D Secure challenge you approve or reject
- Authorise-only mode with later capture or void; full and partial refunds with status transitions
- Subscriptions created from recurring items, with pause/resume/cancel and next-billing dates
- Invoices generated per successful payment, mark-as-paid for authorised orders
- Simulated webhook event log (`payment_intent.*`, `charge.refunded`, `customer.subscription.*`, `invoice.paid`)
- Statistics: gross volume, net after modelled fees (2.9% + €0.30), success rate, average order value, active subscriptions, 7-day volume chart
- Transaction search/filter/sort with a detail view; import/export JSON; `localStorage` persistence; light/dark theme; shortcuts; responsive and accessible

- **v3:** see “What's new in v3” above
- **v2 Pro tools:** coupon manager, disputes, saved methods (token-shaped), partial capture, risk rules, multi-currency display, receipts, idempotency lab

## Usage guide

### 1. Build a cart

Add products (try a monthly plan plus a physical good), adjust quantities, apply `WELCOME10`, and tune tax/shipping to watch totals update.

### 2. Pay with a test card

Use `4242 4242 4242 4242`, any future expiry, any 3-digit CVC. Then repeat with `4000 0000 0000 0002` (declined), `4000 0000 0000 9995` (insufficient funds) and `4000 0025 0000 3155` (3-D Secure prompt).

### 3. Authorise, capture, void

Tick **Authorise only**, pay, then capture or void from the transactions table.

### 4. Refund

On a succeeded payment choose **Refund** and enter a partial or full amount; watch status, net volume and the webhook log update.

### 5. Subscribe

Tick **Create subscription** with a recurring item in the cart, then pause/resume/cancel it in the subscriptions panel.

### 6. Inspect events

Every step appends a simulated webhook payload you can use to design your real handlers.

## Keyboard shortcuts

| Key | Action |
|---|---|
| `/` | Focus product search |
| `P` | Focus the pay button |
| `Ctrl/⌘+S` | Save now |
| `Ctrl/⌘+E` | Export JSON |
| `?` | Shortcut help |

Shortcuts are ignored while typing in a field.

## How it works

- **Single file:** markup, styles and logic live in `index.html` (vanilla HTML/CSS/JS, zero dependencies), so it works offline and is trivial to audit or fork.
- **Persistence:** state is saved to `localStorage` on every change and restored on reload. `{ products[], cart{}, transactions[], subscriptions[], invoices[], events[], promo, theme }` under the `checkoutforge.v1` localStorage key. Transactions store brand + last 4 only — full card numbers are discarded immediately after validation.
- **Import/export:** Export downloads a versioned JSON envelope (`{ app, version, exportedAt, data }`); Import validates the shape, asks for confirmation, and only then replaces local data. Imported text is always HTML-escaped before rendering.
- **Accessibility:** skip link, labelled controls, visible focus rings, `aria-live` announcements for logs/toasts, keyboard-operable cards, `prefers-reduced-motion` support, and a layout that collapses gracefully on phones.
- **Theming:** light/dark toggle, persisted with the rest of your state.

## Privacy & safety

- No network calls, trackers, fonts or CDNs — view source and verify.
- Nothing you type is transmitted anywhere; exports are files you control.
- Read [docs/PARITY_AND_LIMITS.md](docs/PARITY_AND_LIMITS.md) before relying on this for anything real: it states plainly what a browser-only tool cannot do and what a real backend adds.

## Testing

```bash
node tests/test.mjs
```

The test suite checks that the app file, documentation, licence and logo exist, that key features and safety copy are present, that no external resources are referenced, and that the inline script parses as valid JavaScript.

## Project structure

```
index.html                  the whole application
assets/logo.svg             original logo artwork (SVG)
assets/logo.png             logo, 512×512
assets/hero.png             hero artwork, 1600×900
assets/social-preview.png   social preview, 1280×640
docs/PARITY_AND_LIMITS.md   honest capability comparison and limits
tests/test.mjs              dependency-free Node test suite
LICENSE                     MIT
```

## Architecture & security model (masterclass)

- **One file, zero dependencies.** Markup, styles and logic live in `index.html` (vanilla HTML/CSS/JS). No build step, no CDN, no fonts, no analytics — open it from `file://` or any static host and it works offline. View-source is the full audit.
- **State & persistence.** All state lives in `localStorage` under a versioned key and is saved on every change. Export produces a versioned JSON envelope (`{ app, version, exportedAt, data }`); Import validates the shape, asks for confirmation, and only then replaces local data.
- **Injection safety.** Every user-typed string is HTML-escaped before rendering (`esc()`), there is no `eval()`, no `innerHTML` with unescaped data, and no network API is called anywhere in the file — the test suite enforces all three.
- **Secrets hygiene.** `localStorage` is plain text. This tool warns where secret-looking input is detected, masks sensitive values by default where applicable, and never asks for real credentials. Treat exports as sensitive files.
- **Accessibility.** Skip link, labelled controls, visible focus rings, `aria-live` announcements, keyboard shortcuts that yield while typing, `prefers-reduced-motion` support, and a layout that collapses gracefully on phones. Light/dark theme is persisted.
- **Deterministic simulation.** Outcomes are rules in the page (documented triggers such as a failing step), not randomness — so a rehearsal is reproducible and teachable.

## Testing strategy

```bash
node tests/test.mjs
```

The dependency-free suite checks: required files exist; the page is responsive, accessible and shortcut-wired; **no external resources and no `eval()`**; the inline script parses; the README and parity doc are substantive and honest; the MIT licence is present; the logo/hero/social artwork exists as valid PNGs with the right dimensions; and — since v2 — it **extracts the pure-logic core** (`/*PRO-CORE-START*/ … /*PRO-CORE-END*/`) and unit-tests it directly (validation, money math, gates, diffs), so core rules are verified without a browser.

## Troubleshooting

| Symptom | Fix |
|---|---|
| My data disappeared | Site data was cleared or you opened a different browser/profile. Restore from your last Export JSON. |
| Import says "invalid shape" | The file is not an export from this app (or was edited). Re-export from the source browser. |
| Keyboard shortcuts do nothing | You are typing in a field — shortcuts intentionally yield. Click outside the field first. |
| Something looks stale after an update | Hard-refresh once; state is versioned and migrated or re-seeded safely. |
| I need this to do the real thing | Read [docs/PARITY_AND_LIMITS.md](docs/PARITY_AND_LIMITS.md) — it states exactly what a real backend adds and when to use one. |

## FAQ

**Is it really free?** Yes — MIT licence, no account, no paid tier, no telemetry. Fork it, ship it, sell services around it.

**Does it phone home?** No. There are no network calls in the file; the test suite fails if an external resource sneaks in.

**Can I host it for my team?** Any static host works (GitHub Pages, Netlify, a plain web server). Remember each visitor gets their own local data — there is no shared backend or sync.

**Why simulate instead of integrating?** Rehearsal is the product: learn the workflow, states and failure modes with zero setup, zero cost and zero risk, then graduate to a real backend knowing exactly what you need.

## Roadmap

- Subscription trials, proration and dunning rehearsal
- Payout schedule simulation
- Tax-rate tables per country (rehearsal data)


## Contributing

Issues and pull requests are welcome. Please keep the zero-dependency, single-file, local-first constraints: no build step, no external requests, no tracking, and honest simulation labelling wherever behaviour is modelled rather than real.

## Licence

[MIT](LICENSE) — free to use, modify and distribute, including commercially, with the copyright notice preserved.
