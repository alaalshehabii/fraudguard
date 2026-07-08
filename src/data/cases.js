/**
 * Case workflow · turns a flat transaction list into worked cases.
 *
 * Each transaction carries case fields (assignee / workState / resolution)
 * plus a caseCreatedAt used for SLA aging. Resolutions capture WHY a decision
 * was made (reason codes), which drives the live operations metrics.
 */

// Decision outcomes and how they map onto the transaction status.
export const OUTCOMES = {
  confirmed_fraud:   { label: 'Confirmed fraud',    maps: 'rejected', tone: 'danger'  },
  false_positive:    { label: 'False positive',     maps: 'approved', tone: 'warning' },
  legitimate:        { label: 'Legitimate',         maps: 'approved', tone: 'success' },
  customer_verified: { label: 'Customer verified',  maps: 'approved', tone: 'success' },
};

export const WORK_STATES = ['unassigned', 'assigned', 'investigating', 'resolved'];

// SLA target (hours to resolve) by effective risk level.
export const SLA_HOURS = { critical: 4, high: 12, medium: 24, low: 48 };

function addHours(iso, h) {
  return new Date(new Date(iso).getTime() + h * 3600000).toISOString();
}

/** Derive initial case fields from a seeded transaction. */
export function seedCaseFields(t, nowMs = Date.now()) {
  const isOpen = t.status === 'pending' || t.status === 'escalated';
  const workState = t.status === 'pending' ? 'unassigned'
    : t.status === 'escalated' ? 'assigned'
    : 'resolved';
  const assignee = t.reviewedBy || null;

  // Open cases get a recent createdAt so SLA aging is meaningful; resolved
  // cases keep their historical date (so charts stay multi-month).
  const n = parseInt(String(t.id).replace(/\D/g, ''), 10) || 1;
  const ageHrs = (n * 7) % 60; // deterministic spread 0–59h
  const caseCreatedAt = isOpen ? new Date(nowMs - ageHrs * 3600000).toISOString() : t.date;

  let resolution = null;
  if (t.status === 'approved') {
    resolution = { outcome: 'legitimate', reasonCode: 'Verified activity', note: '', resolvedBy: assignee || 'System', resolvedAt: addHours(t.date, 6) };
  } else if (t.status === 'rejected') {
    resolution = { outcome: 'confirmed_fraud', reasonCode: 'Fraud confirmed', note: '', resolvedBy: assignee || 'System', resolvedAt: addHours(t.date, 8) };
  }
  return { assignee, workState, caseCreatedAt, resolution };
}

/** SLA aging state for a case. */
export function slaInfo(tx, now = Date.now()) {
  const created = new Date(tx.caseCreatedAt || tx.date).getTime();
  const hrs = SLA_HOURS[tx.riskLevel] ?? 24;
  const dueAt = created + hrs * 3600000;
  const open = tx.workState !== 'resolved';
  let state = 'resolved';
  if (open) {
    if (now > dueAt) state = 'breached';
    else if (now > dueAt - 2 * 3600000) state = 'due-soon';
    else state = 'ontime';
  }
  return { dueAt, state, ageHrs: Math.max(0, Math.round((now - created) / 3600000)) };
}

/** Operations metrics computed from resolved cases (recompute live). */
export function computeCaseMetrics(txns, now = Date.now()) {
  const resolved = txns.filter(t => t.workState === 'resolved' && t.resolution);
  const fp = resolved.filter(t => t.resolution.outcome === 'false_positive').length;
  const fraud = resolved.filter(t => t.resolution.outcome === 'confirmed_fraud');
  const open = txns.filter(t => t.workState !== 'resolved');
  const breached = open.filter(t => slaInfo(t, now).state === 'breached').length;

  const handled = resolved.filter(t => t.resolution.resolvedAt);
  const avgHandleHrs = handled.length
    ? Math.round(handled.reduce((s, t) =>
        s + (new Date(t.resolution.resolvedAt) - new Date(t.caseCreatedAt || t.date)), 0)
        / handled.length / 3600000)
    : 0;

  return {
    resolved: resolved.length,
    fp,
    fpRate: resolved.length ? Math.round((fp / resolved.length) * 100) : 0,
    fraudCount: fraud.length,
    fraudValue: fraud.reduce((s, t) => s + (t.amount || 0), 0),
    open: open.length,
    breached,
    avgHandleHrs,
  };
}
