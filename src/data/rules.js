/**
 * Detection rules engine.
 *
 * This is the heart of the "effective risk" model. A transaction's risk score
 * is NO LONGER baked in · it is computed by running the currently-enabled
 * rules against the transaction's attributes. Toggling a rule or changing a
 * threshold re-scores every transaction, so alerts, queues, and dashboards all
 * react live.
 *
 * Rules are plain data (so they persist to localStorage); `ruleMatches`
 * interprets each rule against a transaction.
 */

// Reference sets used by some rule types
export const HIGH_RISK_COUNTRIES = new Set(['Russia', 'Nigeria']);
export const NEW_DEVICES = new Set(['Unknown Device', 'New Device', 'Burner Phone', 'Linux CLI']);
export const SUSPICIOUS_IPS = new Set([
  '185.220.101.45', // known Tor exit
  '45.33.32.156',
  '203.0.113.22',
  '198.51.100.5',
  '91.108.4.0',
]);

// ── Seed rules (managers/admins can toggle & tune these) ────────────
export const RULES = [
  { id: 'r_country',  name: 'High-risk corridor',        ar: 'وجهة عالية الخطورة',  type: 'high_risk_country', param: null,  weight: 30, enabled: true, severity: 'critical',
    description: 'Counterparty located in a high-risk / sanctioned country.' },
  { id: 'r_struct',   name: 'Structuring',               ar: 'تجزئة المبالغ',       type: 'structuring',       param: 10000, weight: 28, enabled: true, severity: 'high',
    description: 'Amount sits just below a reporting threshold (possible structuring).' },
  { id: 'r_amount',   name: 'Large transfer',            ar: 'تحويل كبير',          type: 'amount_threshold',  param: 5000,  weight: 25, enabled: true, severity: 'high',
    description: 'Transaction amount exceeds the configured threshold.' },
  { id: 'r_velocity', name: 'Velocity spike',            ar: 'تسارع المعاملات',     type: 'velocity',          param: null,  weight: 24, enabled: true, severity: 'high',
    description: 'Rapid succession of transactions on the account.' },
  { id: 'r_device',   name: 'New / unknown device',      ar: 'جهاز غير معروف',      type: 'new_device',        param: null,  weight: 22, enabled: true, severity: 'high',
    description: 'Transaction originated from an unrecognized or throwaway device.' },
  { id: 'r_crypto',   name: 'Crypto exchange',           ar: 'منصة عملات رقمية',    type: 'crypto_exchange',   param: null,  weight: 20, enabled: true, severity: 'high',
    description: 'Destination is a cryptocurrency exchange.' },
  { id: 'r_ip',       name: 'Proxy / suspicious IP',     ar: 'عنوان IP مريب',       type: 'suspicious_ip',     param: null,  weight: 18, enabled: true, severity: 'medium',
    description: 'Originating IP matches a known VPN/proxy/threat list.' },
  { id: 'r_cross',    name: 'Cross-border (non-BHD)',    ar: 'معاملة دولية',        type: 'cross_border',      param: null,  weight: 15, enabled: true, severity: 'medium',
    description: 'Settlement currency is not the home currency (BHD).' },
  { id: 'r_hours',    name: 'Off-hours activity',        ar: 'خارج ساعات العمل',    type: 'off_hours',         param: 5,     weight: 12, enabled: true, severity: 'low',
    description: 'Transaction occurred between midnight and the configured hour.' },
];

// ── Rule evaluation ─────────────────────────────────────────────────
export function ruleMatches(rule, tx) {
  switch (rule.type) {
    case 'amount_threshold':  return tx.amount > (rule.param ?? 5000);
    case 'high_risk_country': return HIGH_RISK_COUNTRIES.has(tx.country);
    case 'new_device':        return NEW_DEVICES.has(tx.device);
    case 'suspicious_ip':     return SUSPICIOUS_IPS.has(tx.ip);
    case 'off_hours': {
      const h = new Date(tx.date).getUTCHours();
      return h < (rule.param ?? 5);
    }
    case 'crypto_exchange':   return tx.category === 'Crypto Exchange';
    case 'cross_border':      return tx.currency !== 'BHD';
    case 'structuring': {
      const t = rule.param ?? 10000;
      return tx.amount >= t - 1000 && tx.amount < t;
    }
    case 'velocity':
      return Array.isArray(tx.fraudIndicators) &&
        tx.fraudIndicators.some(i => /velocit|rapid|succession/i.test(i));
    default:
      return false;
  }
}

export function riskLevelFromScore(score) {
  if (score >= 85) return 'critical';
  if (score >= 65) return 'high';
  if (score >= 40) return 'medium';
  return 'low';
}

export function recommend(level) {
  switch (level) {
    case 'critical': return 'Block transaction and freeze account immediately.';
    case 'high':     return 'Hold for senior analyst review before releasing funds.';
    case 'medium':   return 'Request customer verification via registered contact.';
    default:         return 'Standard monitoring · no immediate action required.';
  }
}

// Human-readable explanation generated from the signals that actually fired,
// so the "Risk Analysis" text always matches the Fraud Indicators shown.
const RULE_DESC_BY_NAME = Object.fromEntries(RULES.map(r => [r.name, r.description]));
const SPECIAL_DESC = {
  Blocklisted: 'one of its attributes matches an active blocklist entry',
  Watchlisted: 'one of its attributes matches an active watchlist entry',
};

export function explainIndicators(indicators, level) {
  const real = (indicators || []).filter(i => i && i !== 'No active fraud signals');
  if (!real.length) {
    return 'No active detection rules were triggered. This transaction is consistent with the customer\'s normal activity and presents low risk.';
  }
  const parts = real.map(i => {
    if (RULE_DESC_BY_NAME[i]) return RULE_DESC_BY_NAME[i].replace(/\.$/, '').replace(/^./, c => c.toLowerCase());
    if (SPECIAL_DESC[i]) return SPECIAL_DESC[i];
    const m = /^(.*) customer$/.exec(i);
    if (m) return `the customer is flagged as "${m[1]}"`;
    return i.toLowerCase();
  });
  const lead = {
    critical: 'flagged as CRITICAL risk',
    high:     'flagged as HIGH risk',
    medium:   'flagged as MEDIUM risk',
    low:      'assessed as LOW risk',
  }[level] || 'assessed';
  const joined = parts.length === 1
    ? parts[0]
    : `${parts.slice(0, -1).join('; ')}; and ${parts[parts.length - 1]}`;
  return `Transaction ${lead} because ${joined}.`;
}

/**
 * Evaluate one transaction against the active rules.
 * Returns effective score, level, and the rules that fired.
 */
export function evaluateTransaction(tx, rules) {
  let score = 0;
  const triggered = [];
  for (const r of rules) {
    if (r.enabled && ruleMatches(r, tx)) {
      score += r.weight;
      triggered.push(r);
    }
  }
  score = Math.min(100, score);
  return { score, level: riskLevelFromScore(score), triggered };
}

/**
 * Map raw transactions → effective transactions. Overrides riskScore /
 * riskLevel / fraudIndicators / recommendedAction with rule-driven values
 * while preserving the workflow fields (status, notes, timeline, etc.).
 */
export function evaluateAll(txns, rules) {
  return txns.map(tx => {
    const { score, level, triggered } = evaluateTransaction(tx, rules);
    return {
      ...tx,
      baseScore: tx.baseScore ?? tx.riskScore,
      riskScore: score,
      riskLevel: level,
      triggeredRules: triggered.map(r => ({ id: r.id, name: r.name, weight: r.weight, severity: r.severity })),
      fraudIndicators: triggered.length ? triggered.map(r => r.name) : ['No active fraud signals'],
      recommendedAction: recommend(level),
    };
  });
}

/** How many transactions a single rule currently matches (ignores enabled). */
export function countRuleMatches(rule, txns) {
  let n = 0;
  for (const tx of txns) if (ruleMatches(rule, tx)) n++;
  return n;
}
