# FraudShield — Functional Upgrade Plan

Goal: move the app from "dashboards + static data" to a system where **inputs change state and everything downstream reacts** — mirroring how real fraud analysts and managers actually work.

Scope of this plan: onboarding change + four features you selected — Watchlist/Blocklist, Rules Engine with live re-scoring, Case Workflow with live metrics, and Customer 360. No code is written yet; this is the blueprint.

---

## 0. The core architectural idea (foundation for everything)

Today, each transaction's `riskScore`, `riskLevel`, and `fraudIndicators` are **baked in at seed time** and never change. That's why the app feels static — nothing an analyst or manager does can move those numbers.

The fix is to split risk into two layers:

- **Base layer (immutable seed):** raw transaction attributes — amount, currency, country, device, IP, merchant, timestamp, customer, plus a `baseScore` and base indicators.
- **Effective layer (derived, live):** `effectiveScore`, `effectiveLevel`, and `effectiveFlags` are **computed** by applying the currently-active **rules** and **watchlist** on top of the base layer.

This is computed once in the store with `useMemo(() => evaluate(transactions, rules, watchlist), [transactions, rules, watchlist])`. The moment a manager toggles a rule or an analyst adds a blocklist entry, `evaluate()` re-runs and **every table, dashboard, alert count, and KPI updates**. That single pattern is what makes the whole app feel alive.

Everything below builds on this evaluate() pipeline.

> Note: state is in-memory (per your "no DB, frontend only" decision), so changes persist during the session and reset on a hard refresh. I can optionally mirror to `localStorage` so rules/watchlist/case state survive refresh — flag if you want that.

---

## 1. Onboarding change (quick)

Keep the branded splash, but show it **once per browser session** instead of on every load.

- Use `sessionStorage` flag `fraudshield_booted`. On first mount of a session, show splash; set the flag; subsequent refreshes/navigation skip it.
- Keep the anti-flash theme script as-is.
- Effort: ~15 minutes.

Alternative if you prefer: move the loader into the login submit (real authentication wait) and drop the boot splash. Your call.

---

## 2. Feature — Watchlist / Blocklist

**Problem it solves:** analysts repeatedly see the same bad IBANs, devices, IPs, or high-risk corridors and have no way to make the system "remember" them. A blocklist is the most tangible cause→effect action in fraud ops.

**Data model** (new store slice `watchlist`):
```
{ id, kind: 'iban'|'device'|'ip'|'country'|'merchant'|'customer',
  value, severity: 'watch'|'block', reason, addedBy, addedAt, active }
```

**Behaviour:**
- `watch` → matching transactions get a "Watchlisted" flag and a risk bump (e.g. +20).
- `block` → matching transactions are forced to `critical` and flagged "Blocklisted".
- Matching is evaluated inside `evaluate()`, so adding an entry **instantly re-flags existing matching transactions** and any future ones.

**UI:**
- New **Watchlist** page (nav for all roles; analysts can add `watch`, managers/admin can add `block` and remove).
- Add-entry form (kind + value + severity + reason).
- On **Transaction Details**, quick actions: "Add IBAN to blocklist", "Block this device" — one click, and the details page + tables reflect the new flag immediately.
- Watchlist badge shown on the transactions table and alerts.

**Store actions:** `addWatchlistEntry`, `removeWatchlistEntry`, `toggleWatchlistEntry` (+ audit log entries).

---

## 3. Feature — Rules Engine + live re-scoring

**Problem it solves:** this is the manager's real job. Too many false positives burn analyst hours; too few let fraud through. Managers tune **rules and thresholds**; the whole detection surface should shift when they do.

**Data model** (new store slice `rules`, seeded ~8 realistic rules mapped to the fraud indicators the app already uses):
```
{ id, name, description, enabled,
  attribute: 'amount'|'country'|'device'|'ip'|'hour'|'velocity'|'category',
  operator: '>'|'in'|'=='|'is-new', threshold/value,
  scoreWeight, severity }
```
Example seed rules:
- Large transfer: `amount > 5,000 BHD` → +25
- High-risk corridor: `country in [flagged list]` → +30
- New/unknown device → +20
- Proxy/foreign IP → +15
- Off-hours (00:00–05:00) → +10
- Crypto/gambling category → +20
- Velocity spike / structuring → +25

**Behaviour:**
- `evaluate()` runs each **enabled** rule against every transaction, sums `scoreWeight` contributions onto the base, clamps to 0–100, and derives level via the existing `riskLevelFromScore`.
- The reasons that fired become the transaction's `effectiveFlags` (replacing the static `fraudIndicators` on screen, so the "why" always matches current rules).
- Toggling a rule off **lowers scores** for transactions it was flagging → they may drop out of Alerts and the pending queue; dashboards recompute. Toggling on does the reverse.

**UI:**
- New **Rules** page (manager + admin). Each rule: enable/disable toggle, editable threshold/value, severity, weight, and a **live "Currently affects N transactions"** counter that updates as you edit.
- A small "Simulation" readout: "Active rules flag X of 200 transactions (Y critical)."

**Store actions:** `toggleRule`, `updateRule` (+ audit log).

---

## 4. Feature — Case Workflow + live metrics

**Problem it solves:** analysts don't work a flat list — they own cases, avoid collisions, hit SLAs, and must record **why** they decided something. Managers need real ops metrics, not just counts.

**Data model** (case layer on each transaction, or a parallel `cases` map keyed by txId):
```
{ txId, workState: 'unassigned'|'assigned'|'investigating'|'resolved',
  assignee, createdAt, dueAt,
  resolution: { outcome: 'confirmed_fraud'|'false_positive'|'legitimate'|'customer_verified',
                reasonCode, note, resolvedBy, resolvedAt } | null }
```
- `dueAt` derived from severity (e.g. critical = 4h SLA, high = 12h, else 24h) off `createdAt`.

**Behaviour / workflow:**
- **Claim / assign:** analyst claims a case → `assignee = me`, state `assigned`. Prevents two people working the same one.
- **My Queue** page: cases assigned to me, plus a claimable pool.
- **Investigate → Resolve:** the existing approve/reject/escalate becomes a **resolution modal** that also captures `outcome` + `reasonCode` + note. Approve maps to legitimate/customer_verified; reject maps to confirmed_fraud/false_positive.
- **SLA aging:** each open case shows on-time / due-soon / **breached** badges based on `dueAt`.

**Live metrics (new, recompute from case data):**
- **False-positive rate** = false_positive ÷ total resolved.
- **Confirmed-fraud value prevented** = Σ amount where outcome = confirmed_fraud.
- **Avg handle time** = mean(resolvedAt − createdAt).
- **SLA breach count** and **open cases per analyst**.
- Surfaced on a manager **Operations** panel and as KPI cards that move as analysts resolve cases.

**Store actions:** `claimCase`, `assignCase`, `setCaseState`, `resolveCase` (+ audit log). Metrics via `useMemo`.

---

## 5. Feature — Customer 360

**Problem it solves:** "have we seen this person before?" Analysts need one screen with a customer's whole footprint and repeat-offender signal.

**UI:**
- New **Customers** list page + **Customer 360** detail route (`/:role/customers/:customerId`).
- Profile header (name, bank, country, IBAN, watchlist status).
- All transactions for that customer + a risk-history mini-chart.
- **Repeat-offender indicator:** count of prior confirmed-fraud / escalations / blocklist hits.
- Customer names across tables and Transaction Details become links to this page.

No new store slice needed — it aggregates existing transactions + cases + watchlist by `customerId`.

---

## 6. How the pieces interconnect

```
 Rules ─┐
        ├─► evaluate() ─► effectiveScore / level / flags ─► Tables, Alerts, Dashboards, KPIs
Watchlist┘                                   │
                                             ▼
Case workflow (claim/resolve + reason) ─► live ops metrics (FP rate, value prevented, SLA)
                                             │
Customer 360 ◄── aggregates transactions + cases + watchlist by customer
```

One evaluation pipeline feeds every surface; case outcomes feed a second (metrics) pipeline; Customer 360 reads across both.

---

## 7. New routes & navigation (per role)

| Page | Analyst | Manager | Admin |
|---|---|---|---|
| My Queue | ✓ | ✓ | — |
| Watchlist | view/add watch | + block/remove | full |
| Rules | — | ✓ | ✓ |
| Customers / Customer 360 | ✓ | ✓ | ✓ |
| Operations metrics | — | ✓ | ✓ |

---

## 8. Suggested build order (phased, each independently shippable)

1. **Phase 0 — Re-scoring foundation:** introduce base vs. effective layer + `evaluate()` in the store; point existing tables/dashboards at effective values. (No visible change yet, but unlocks everything.)
2. **Phase 1 — Rules Engine:** seed rules + Rules page + live counters. First big "change one thing, system reacts" win.
3. **Phase 2 — Watchlist/Blocklist:** slice + page + quick actions on Details.
4. **Phase 3 — Case Workflow + metrics:** case layer, My Queue, resolution modal with reason codes, SLA aging, Operations KPIs.
5. **Phase 4 — Customer 360:** customers list + profile aggregation + linking.
6. **Phase 5 — Onboarding tweak + polish pass.**

Estimate: Phases 0–2 are the highest impact for the least work. Phase 3 is the largest. Phase 4 is moderate.

---

## 9. Open decisions for you

1. **Onboarding:** confirm "show once per session" (my assumption) vs. move-to-login vs. remove.
2. **Persistence:** keep pure in-memory (resets on refresh), or mirror rules/watchlist/cases to `localStorage` so your changes survive a refresh? (Recommended: localStorage — makes the "I changed something" feeling stick.)
3. **Build order:** proceed in the phased order above, or reprioritize?
4. **Reason-code lists:** happy with the four outcomes (confirmed fraud / false positive / legitimate / customer verified), or want a different taxonomy?
