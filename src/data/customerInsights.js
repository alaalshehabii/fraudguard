/**
 * Customer 360 insights · aggregation, fraud-ring linking, and standing tiers.
 */
import { riskLevelFromScore } from './rules.js';

// Per-customer standing tiers. Applied on top of rules + watchlist so an
// analyst's judgement about a customer changes their transactions' risk.
export const TIERS = {
  trusted:    { label: 'Trusted',    delta: -35, tone: 'success', desc: 'Known-good customer · risk suppressed to cut false positives.' },
  normal:     { label: 'Normal',     delta: 0,   tone: 'muted',   desc: 'Default standing.' },
  watch:      { label: 'Watch',      delta: 12,  tone: 'warning', desc: 'Slightly elevated scrutiny.' },
  restricted: { label: 'Restricted', delta: 32,  tone: 'danger',  desc: 'Under investigation · transactions auto-elevated.' },
};

/** Apply per-customer standing on top of already-scored transactions. */
export function applyStanding(txns, standing) {
  if (!standing || !Object.keys(standing).length) return txns;
  return txns.map(t => {
    const tier = standing[t.customerId];
    if (!tier || tier === 'normal') return t;
    const meta = TIERS[tier];
    if (!meta || !meta.delta) return { ...t, customerTier: tier };
    let score = Math.max(0, Math.min(100, t.riskScore + meta.delta));
    // A hard blocklist match is absolute: customer standing can never pull a
    // blocklisted transaction below the Critical band.
    if (t.watchHit === 'block') score = Math.max(score, 92);
    const flags = t.fraudIndicators.filter(f => f !== 'No active fraud signals');
    flags.push(`${meta.label} customer`);
    return {
      ...t,
      riskScore: score,
      riskLevel: riskLevelFromScore(score),
      fraudIndicators: flags.length ? flags : t.fraudIndicators,
      customerTier: tier,
    };
  });
}

/** Aggregate a single customer's activity. */
export function getCustomerSummary(customerId, txns) {
  const list = txns.filter(t => t.customerId === customerId);
  const scores = list.map(t => t.riskScore);
  const confirmedFraud = list.filter(t => t.resolution?.outcome === 'confirmed_fraud').length;
  const rejected  = list.filter(t => t.status === 'rejected').length;
  const escalated = list.filter(t => t.status === 'escalated').length;
  return {
    list,
    count: list.length,
    flagged: list.filter(t => ['high', 'critical'].includes(t.riskLevel)).length,
    avg: list.length ? Math.round(scores.reduce((a, b) => a + b, 0) / list.length) : 0,
    max: list.length ? Math.max(...scores) : 0,
    confirmedFraud,
    rejected,
    escalated,
    openCases: list.filter(t => t.workState && t.workState !== 'resolved').length,
    totalValue: list.reduce((s, t) => s + (t.amount || 0), 0),
    lastActivity: list.reduce((m, t) => (t.date > m ? t.date : m), ''),
    repeatOffender: confirmedFraud + rejected,
  };
}

/**
 * Find other customers linked by a shared device or IP.
 * Only "tight" shared values (used by <= threshold distinct customers) count,
 * which filters out generic browsers and surfaces genuine clusters/rings.
 */
export function getLinkedCustomers(customerId, txns, threshold = 6) {
  const devCust = new Map();
  const ipCust  = new Map();
  for (const t of txns) {
    if (!devCust.has(t.device)) devCust.set(t.device, new Set());
    devCust.get(t.device).add(t.customerId);
    if (!ipCust.has(t.ip)) ipCust.set(t.ip, new Set());
    ipCust.get(t.ip).add(t.customerId);
  }

  const mine = txns.filter(t => t.customerId === customerId);
  const myDevices = new Set(mine.map(t => t.device));
  const myIps = new Set(mine.map(t => t.ip));

  const links = new Map();
  for (const t of txns) {
    if (t.customerId === customerId) continue;
    const via = [];
    if (myDevices.has(t.device) && devCust.get(t.device).size <= threshold) via.push(`Device · ${t.device}`);
    if (myIps.has(t.ip) && ipCust.get(t.ip).size <= threshold) via.push(`IP · ${t.ip}`);
    if (!via.length) continue;
    if (!links.has(t.customerId)) {
      links.set(t.customerId, { customerId: t.customerId, name: t.customerName, via: new Set() });
    }
    via.forEach(v => links.get(t.customerId).via.add(v));
  }
  return [...links.values()].map(l => ({ ...l, via: [...l.via] }));
}
