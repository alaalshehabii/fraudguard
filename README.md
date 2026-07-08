# FraudGuard

**FraudGuard** is a web-based transaction risk review console for a Bahrain-based bank's fraud operations team. Banks process thousands of transactions a day, far more than a human can review by hand. FraudGuard automatically assigns every transaction a risk score, flags the suspicious ones, and gives analysts a complete, auditable workflow to investigate each case and decide whether to approve, reject, or escalate it.

> Front-end prototype built with realistic, simulated data. There is no backend or live banking integration — the risk engine, case workflow, and user roles all run in the browser.

## How It Works

Every transaction passes through a transparent, rule-based scoring pipeline that produces a **Transaction Risk Score (TRS)** from 0 to 100:

1. **Detection rules** — each transaction is checked against a set of rules (large transfer, structuring, high-risk corridor, velocity spike, new/unknown device, crypto-exchange destination, proxy/suspicious IP, cross-border currency, off-hours activity). Every rule that fires adds points.
2. **Watchlist / blocklist** — a match against a watched value adds risk; a match against a blocked value forces the transaction to Critical.
3. **Customer standing** — a per-customer tier (Trusted, Watch, Restricted) adjusts the score up or down based on the analyst's judgement of that customer.

The final score places the transaction in a band — **Low, Medium, High,** or **Critical** — and anything in the High or Critical band is flagged for review. Because scoring is a live derivation, changing a rule, adding a watchlist entry, or updating a customer's standing instantly re-scores every affected transaction across the queues and dashboards. There is no "AI" black box; every score can be explained by the exact rules that triggered it.

## Features

- **Rule-based risk scoring** — configurable rules with adjustable weights and thresholds; scores update live across the whole app.
- **Analyst dashboard** — key metrics, a risk-distribution chart, and the most recent high-risk activity at a glance.
- **Case workflow** — analysts claim cases, track SLA aging, and resolve them with reason codes that feed live operations metrics (open cases, SLA breaches, false-positive rate, average handle time, fraud value prevented).
- **Transaction investigation** — full transaction and customer details, the exact fraud indicators that fired, a plain-language risk explanation, an activity timeline, notes, and Approve / Reject / Escalate actions.
- **Watchlist / blocklist** — flag bad IBANs, devices, IPs, countries, merchants, or customers; matching transactions re-score instantly.
- **Quick block** — blocklist a transaction's IBAN, device, or IP directly from its detail page.
- **Customer 360** — a consolidated customer profile with transaction history, risk stats, standing controls, and **linked-account (fraud-ring) detection** that surfaces other customers sharing the same device or IP.
- **CSV import** — bulk-import transactions; each row is scored on import.
- **PDF reports** — generate a transaction report or a customer dossier.
- **Admin console** — a single page for user management, detection-rule tuning, watchlist management, and a searchable audit log.
- **Role-based access** — separate Analyst and Administrator roles, each with its own permissions and views.
- **Auditability** — every decision and configuration change is recorded with the user, action, and timestamp.
- **Localized & themeable** — bilingual English / Arabic labels, BHD as the home currency, and light / dark mode.

## Roles

- **Fraud Analyst** — reviews flagged transactions, investigates and resolves cases, manages the watchlist, and sets customer standing.
- **Administrator** — manages user accounts, configures detection rules and the watchlist, and reviews the audit log.

## Pages

- **Login** — role-based sign-in.
- **Analyst Dashboard** — KPIs, risk distribution, and recent high-risk transactions.
- **Transactions** — *My Queue* (case management with SLA tracking) and *All Transactions* (searchable, filterable, paginated table with CSV import).
- **Transaction Detail** — full investigation view with indicators, risk analysis, notes, actions, and quick-block.
- **Customers / Customer 360** — customer directory and full per-customer profile with linked-account detection.
- **Admin Console** — Users, Detection Rules, Watchlist, and Audit Log tabs.
- **Settings** — profile and appearance (theme).

## Tech Stack

- **React 19** + **Vite**
- **react-router-dom** for routing and role-based route guards
- **Recharts** for data visualization
- **lucide-react** for icons
- **CSS Modules** with a design-token system (light / dark theming)
- **Vitest** for unit tests
- State managed with the React Context API; durable state persisted to the browser's `localStorage`

## Getting Started

```bash
# install dependencies
npm install

# start the dev server
npm run dev

# run the unit tests
npm test

# create a production build
npm run build
```

The app runs at `http://localhost:5173`.


## Testing

Unit tests cover the pure logic modules — scoring, watchlist, customer standing, and case metrics — which are deterministic and independent of the UI:

```bash
npm test
```

## Notes

- All data is simulated and generated from seed files; no real customer information is used.
- Application state persists in the browser and can be restored to the original seeded state from the developer console with `__resetFraudGuard()`.
