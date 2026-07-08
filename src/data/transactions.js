/**
 * 200 realistic hardcoded banking transactions.
 * Fields: id, customerId, customerName, iban, amount, currency,
 *         country, merchant, category, date, riskScore, riskLevel,
 *         status, device, ip, aiExplanation, fraudIndicators,
 *         timeline, analystNote, reviewedBy
 */
import { CUSTOMERS } from './customers.js';

const MERCHANTS = [
  'Amazon EU',        'Netflix',           'Binance',          'Wise Transfer',
  'Steam Store',      'Booking.com',       'Airbnb',           'Uber',
  'PayPal',           'Western Union',     'MoneyGram',        'Revolut',
  'Apple Store',      'Google Pay',        'Shopify Store',    'AliExpress',
  'eBay',             'IKEA Online',       'Zara',             'H&M',
  'Spotify',          'Adobe Creative',    'Microsoft Azure',  'AWS Marketplace',
  'Coinbase',         'Kraken Exchange',   'Binance P2P',      'LocalBitcoins',
  'Talabat',          'Careem',            'Noon',             'Amazon SA',
  'Unknown Merchant', 'Overseas Transfer', 'Shell Gas',        'BP Petrol',
  'Carrefour',        'Tesco',             'Walmart',          'Costco',
  'Lazada',           'Tokopedia',         'Mercado Libre',    'Jumia',
  'Grab Pay',         'Paytm',             'M-Pesa',           'OPay',
  'Benefit Pay',      'Batelco',           'Lulu Hypermarket', 'Bahrain Duty Free',
  'stc Bahrain',      'Zain Bahrain',      'Alosra Supermarket','Seef Mall',
];

const CATEGORIES = [
  'Wire Transfer', 'E-commerce', 'Crypto Exchange', 'Money Services',
  'Subscription', 'Retail', 'Travel', 'Food & Dining',
  'Utilities', 'P2P Transfer', 'ATM Withdrawal', 'Unknown',
];

const DEVICES = [
  'iPhone 14 Pro', 'Samsung Galaxy S23', 'Desktop Chrome', 'Desktop Firefox',
  'iPad Pro', 'Unknown Device', 'Android Chrome', 'MacBook Safari',
  'Windows Edge', 'New Device', 'Burner Phone', 'Linux CLI',
];

const IPS = [
  '185.220.101.45', '91.108.4.0',    '203.0.113.22',  '198.51.100.5',
  '10.0.0.1',       '77.88.55.33',   '213.180.193.3', '8.8.8.8',
  '1.1.1.1',        '192.168.1.100', '45.33.32.156',  '104.16.0.1',
  '172.217.14.78',  '151.101.1.140', '99.84.100.1',   '3.5.140.2',
];

const AI_EXPLANATIONS = [
  'Transaction originated from a new, unrecognized device not previously associated with this account.',
  'Transfer amount exceeds the customer\'s 90-day average transaction value by more than 300%.',
  'Rapid succession of transfers detected · 5 transactions within a 10-minute window.',
  'High-risk destination country with elevated fraud and money-laundering indicators.',
  'IP address flagged in threat intelligence database as known VPN/proxy exit node.',
  'First-time merchant with no prior transaction history for this customer.',
  'Transaction initiated at an unusual time (3:47 AM local time) outside normal activity window.',
  'Multiple failed authentication attempts before this transaction was approved.',
  'Billing country does not match the card\'s registered country of issue.',
  'Transaction pattern matches known card-testing attack signature.',
  'Customer account was recently modified · email and phone updated 48 hours ago.',
  'Velocity rule triggered: amount just below reporting threshold ($9,900).',
  'Device fingerprint matches a fingerprint associated with previous fraud cases.',
  'Geolocation shows transaction originated 4,200 km from customer\'s last known location.',
  'Cryptocurrency exchange destination · high correlation with money laundering typology.',
  'High-risk merchant category detected with no prior history for this customer.',
  'Structuring behavior detected: five $1,900 transactions in 24 hours to avoid $10K threshold.',
  'Transaction to unregulated overseas wire service flagged by SWIFT network.',
  'Card number was part of a recent data breach notification from a third-party retailer.',
  'Customer previously reported similar transaction as unauthorized within last 90 days.',
  'Cross-border transaction with currency conversion anomaly · rate differs by 12%.',
  'Merchant category code (MCC) inconsistent with customer\'s historical spending profile.',
  'Account login used Tor browser immediately before this transaction.',
  'Transaction destination IBAN appears on internal watchlist.',
  'Low transaction amount but high velocity · potential micro-transaction fraud.',
];

const FRAUD_INDICATORS = [
  ['New device', 'Unusual location', 'Night-time transaction'],
  ['High amount', 'First-time merchant', 'Velocity spike'],
  ['Crypto destination', 'Proxy IP', 'Account recently modified'],
  ['Threshold structuring', 'Multiple accounts', 'Rapid succession'],
  ['Watchlist IBAN', 'High-risk country', 'Unusual MCC'],
  ['Card-testing pattern', 'Foreign IP', 'Data breach correlation'],
  ['Tor browser login', 'Geolocation mismatch', 'Prior fraud report'],
  ['High-risk merchant', 'Large amount', 'No prior history'],
  ['Wire service', 'Unregulated destination', 'Currency mismatch'],
  ['Micro-transactions', 'High velocity', 'Multiple failed auth'],
];

const STATUSES = ['pending', 'approved', 'rejected', 'escalated'];
const RISK_LEVELS = ['low', 'medium', 'high', 'critical'];

// Deterministic pseudo-random helpers
function seededRandom(seed) {
  let s = seed;
  return function () {
    s = (s * 1664525 + 1013904223) & 0xffffffff;
    return (s >>> 0) / 4294967296;
  };
}

function pick(arr, rng) {
  return arr[Math.floor(rng() * arr.length)];
}

function riskLevelFromScore(score) {
  if (score >= 85) return 'critical';
  if (score >= 65) return 'high';
  if (score >= 40) return 'medium';
  return 'low';
}

function statusFromRisk(level, rng) {
  const r = rng();
  if (level === 'critical') {
    if (r < 0.35) return 'pending';
    if (r < 0.55) return 'escalated';
    if (r < 0.80) return 'rejected';
    return 'approved';
  }
  if (level === 'high') {
    if (r < 0.40) return 'pending';
    if (r < 0.60) return 'escalated';
    if (r < 0.80) return 'rejected';
    return 'approved';
  }
  if (level === 'medium') {
    if (r < 0.25) return 'pending';
    if (r < 0.35) return 'escalated';
    if (r < 0.50) return 'rejected';
    return 'approved';
  }
  // low
  if (r < 0.05) return 'pending';
  if (r < 0.02) return 'rejected';
  return 'approved';
}

function generateDate(index, rng) {
  const base = new Date('2024-01-01T00:00:00Z');
  const msPerDay = 86400000;
  // Spread 200 txns across ~180 days
  const dayOffset = Math.floor((index / 200) * 180) + Math.floor(rng() * 3);
  const hour = Math.floor(rng() * 24);
  const minute = Math.floor(rng() * 60);
  const d = new Date(base.getTime() + dayOffset * msPerDay + hour * 3600000 + minute * 60000);
  return d.toISOString();
}

function generateAmount(riskLevel, rng) {
  switch (riskLevel) {
    case 'critical': return Math.round(8000 + rng() * 92000);
    case 'high':     return Math.round(3000 + rng() * 47000);
    case 'medium':   return Math.round(500  + rng() * 9500);
    default:         return Math.round(10   + rng() * 4990);
  }
}

function buildTimeline(status, date, rng) {
  const d = new Date(date);
  const events = [
    { time: d.toISOString(), event: 'Transaction submitted', icon: 'created' },
    {
      time: new Date(d.getTime() + Math.floor(rng() * 120000)).toISOString(),
      event: 'Risk engine evaluated · score computed',
      icon: 'ai',
    },
  ];
  if (status === 'pending') {
    events.push({
      time: new Date(d.getTime() + Math.floor(rng() * 300000 + 120000)).toISOString(),
      event: 'Queued for manual review',
      icon: 'queue',
    });
  } else if (status === 'escalated') {
    events.push({
      time: new Date(d.getTime() + Math.floor(rng() * 300000 + 120000)).toISOString(),
      event: 'Flagged and escalated for senior review',
      icon: 'escalate',
    });
  } else if (status === 'rejected') {
    events.push({
      time: new Date(d.getTime() + Math.floor(rng() * 600000 + 300000)).toISOString(),
      event: 'Analyst reviewed and rejected transaction',
      icon: 'reject',
    });
  } else {
    events.push({
      time: new Date(d.getTime() + Math.floor(rng() * 600000 + 300000)).toISOString(),
      event: 'Transaction approved and cleared',
      icon: 'approve',
    });
  }
  return events;
}

// ── Generate 200 transactions ─────────────────────────────────────
// BHD (Bahraini Dinar) is the home currency and dominates the mix;
// the remainder are Gulf / international currencies (cross-border activity).
const CURRENCIES = ['BHD', 'BHD', 'BHD', 'BHD', 'BHD', 'BHD', 'SAR', 'AED', 'USD', 'EUR', 'GBP', 'KWD', 'INR'];

const REVIEWERS = ['Noor Al-Ansari', 'Yusuf Al-Sayed', 'Aisha Buhazza', 'Omar Fakhro', null, null, null];

// Planted fraud rings: these customers share a device fingerprint + IP, so the
// Customer 360 "linked accounts" view surfaces a genuine cluster (not noise).
const RINGS = {
  C011: { device: 'Fingerprint 7A3F-9C', ip: '45.33.32.156' },
  C012: { device: 'Fingerprint 7A3F-9C', ip: '45.33.32.156' },
  C013: { device: 'Fingerprint 7A3F-9C', ip: '45.33.32.156' },
  C024: { device: 'Fingerprint B12E-4D', ip: '203.0.113.22' },
  C025: { device: 'Fingerprint B12E-4D', ip: '203.0.113.22' },
  C026: { device: 'Fingerprint B12E-4D', ip: '203.0.113.22' },
};

export const TRANSACTIONS = Array.from({ length: 200 }, (_, i) => {
  const rng = seededRandom(i * 7919 + 13);
  const idx = i + 1;
  const customer = CUSTOMERS[i % CUSTOMERS.length];
  const riskScore = Math.round(5 + rng() * 95);
  const riskLevel = riskLevelFromScore(riskScore);
  const status = statusFromRisk(riskLevel, seededRandom(i * 3571 + 7));
  const amount = generateAmount(riskLevel, seededRandom(i * 2311 + 3));
  const date = generateDate(i, seededRandom(i * 1597 + 11));
  const aiIdx = Math.floor(seededRandom(i * 4567 + 5)() * AI_EXPLANATIONS.length);
  const fiIdx = Math.floor(seededRandom(i * 8111 + 17)() * FRAUD_INDICATORS.length);
  const rng2 = seededRandom(i * 6271 + 9);

  // Base device/IP, overridden for planted-ring customers so they cluster.
  let device = pick(DEVICES, seededRandom(i * 3001 + 27));
  let ip = pick(IPS, seededRandom(i * 2003 + 29));
  const ring = RINGS[customer.id];
  if (ring) { device = ring.device; ip = ring.ip; }

  return {
    id: `TXN-${String(idx).padStart(5, '0')}`,
    customerId: customer.id,
    customerName: customer.name,
    customerEmail: customer.email,
    customerPhone: customer.phone,
    customerCity: customer.city,
    iban: customer.iban,
    bank: customer.bank,
    amount,
    currency: pick(CURRENCIES, rng2),
    country: customer.country,
    merchant: pick(MERCHANTS, seededRandom(i * 9001 + 21)),
    category: pick(CATEGORIES, seededRandom(i * 4001 + 23)),
    date,
    device,
    ip,
    riskScore,
    riskLevel,
    status,
    aiExplanation: AI_EXPLANATIONS[aiIdx],
    fraudIndicators: FRAUD_INDICATORS[fiIdx],
    timeline: buildTimeline(status, date, seededRandom(i * 5003 + 31)),
    analystNote: status !== 'pending'
      ? pick([
          'Verified with customer · legitimate transaction.',
          'Customer unresponsive · flagged for follow-up.',
          'Pattern consistent with fraud · blocking card.',
          'Manager escalation requested due to amount threshold.',
          'Third-party verification completed.',
          null,
        ], seededRandom(i * 1009 + 37))
      : null,
    reviewedBy: ['approved', 'rejected', 'escalated'].includes(status)
      ? pick(REVIEWERS, seededRandom(i * 7001 + 41))
      : null,
    recommendedAction: riskLevel === 'critical'
      ? 'Block transaction and freeze account immediately.'
      : riskLevel === 'high'
        ? 'Hold for senior analyst review before releasing funds.'
        : riskLevel === 'medium'
          ? 'Request customer verification via registered contact.'
          : 'Standard monitoring · no immediate action required.',
  };
});

// ── Derived statistics ────────────────────────────────────────────
// Each helper accepts a transactions array so it can operate on the
// live in-memory store (falls back to the seed data when called bare).
export function getStats(txns = TRANSACTIONS) {
  const total     = txns.length;
  const flagged   = txns.filter(t => ['high','critical'].includes(t.riskLevel)).length;
  const pending   = txns.filter(t => t.status === 'pending').length;
  const approved  = txns.filter(t => t.status === 'approved').length;
  const rejected  = txns.filter(t => t.status === 'rejected').length;
  const escalated = txns.filter(t => t.status === 'escalated').length;
  const avgRisk   = total ? Math.round(txns.reduce((s, t) => s + t.riskScore, 0) / total) : 0;

  return { total, flagged, pending, approved, rejected, escalated, avgRisk };
}

export function getRiskDistribution(txns = TRANSACTIONS) {
  return RISK_LEVELS.map(level => ({
    name: level.charAt(0).toUpperCase() + level.slice(1),
    value: txns.filter(t => t.riskLevel === level).length,
  }));
}

export function getMonthlyTrend(txns = TRANSACTIONS) {
  const map = {};
  txns.forEach(t => {
    const d = new Date(t.date);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    if (!map[key]) map[key] = { month: key, total: 0, flagged: 0, approved: 0, rejected: 0 };
    map[key].total++;
    if (['high','critical'].includes(t.riskLevel)) map[key].flagged++;
    if (t.status === 'approved') map[key].approved++;
    if (t.status === 'rejected') map[key].rejected++;
  });
  return Object.values(map).sort((a, b) => a.month.localeCompare(b.month)).map(m => ({
    ...m,
    month: new Date(m.month + '-01').toLocaleDateString('en-US', { month: 'short', year: '2-digit' }),
  }));
}

export function getCategoryBreakdown(txns = TRANSACTIONS) {
  const map = {};
  txns.forEach(t => {
    map[t.category] = (map[t.category] || 0) + 1;
  });
  return Object.entries(map)
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 8);
}
