/**
 * DataContext · the single in-memory store for the whole app.
 *
 * Everything that used to read the frozen `TRANSACTIONS` / `USERS` modules
 * directly now reads from here instead. Because this lives in React state,
 * user actions (approve / reject / escalate / notes / user CRUD) actually
 * mutate the data and every page re-renders with the new values.
 *
 * No database, no backend · state lives in React and is mirrored to
 * localStorage, so changes survive a page refresh. `resetData()` restores
 * the seeded demo data. This is the "frontend only, no DB" behaviour requested.
 */
import { createContext, useContext, useState, useCallback, useMemo, useEffect } from 'react';
import {
  TRANSACTIONS,
  getStats,
  getRiskDistribution,
  getMonthlyTrend,
  getCategoryBreakdown,
} from '../data/transactions';
import { USERS } from '../data/users';
import { RULES, evaluateAll, countRuleMatches as countMatches, explainIndicators, recommend } from '../data/rules';
import { WATCHLIST, applyWatchlist, countWatchlistMatches } from '../data/watchlist';
import { seedCaseFields, computeCaseMetrics, OUTCOMES } from '../data/cases';
import { applyStanding } from '../data/customerInsights';
import { CUSTOMERS } from '../data/customers';

const DataContext = createContext(null);

// ── Persistence ────────────────────────────────────────────────────
// State is mirrored to localStorage so an analyst's decisions, notes,
// user changes, and audit trail survive a page refresh. Bump the version
// when the data shape changes so stale saved state is discarded.
const STORAGE_KEY = 'fraudguard_state_v7';

function loadPersisted() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function seedTransactions() {
  return TRANSACTIONS.map(t => ({
    ...t,
    timeline: t.timeline.map(e => ({ ...e })),
    ...seedCaseFields(t),
  }));
}
function seedUsers() {
  // Keep passwords so these accounts (and any added later) can authenticate.
  return USERS.map(u => ({ ...u, active: true }));
}
function seedRules() {
  return RULES.map(r => ({ ...r }));
}
function seedWatchlist() {
  return WATCHLIST.map(w => ({ ...w }));
}

// Seed audit trail (grows as users perform actions)
const INITIAL_AUDIT = [
  { id: 'seed-1',  user: 'Noor Al-Ansari',   action: 'Approved transaction TXN-00012',             time: '2024-06-15 09:32', type: 'approve'  },
  { id: 'seed-2',  user: 'Yusuf Al-Sayed',   action: 'Rejected transaction TXN-00045',             time: '2024-06-15 09:45', type: 'reject'   },
  { id: 'seed-3',  user: 'Layla Hassan',     action: 'Created user account for Aisha Buhazza',     time: '2024-06-15 10:01', type: 'admin'    },
  { id: 'seed-4',  user: 'Layla Hassan',     action: 'Overrode and approved escalation TXN-00089',  time: '2024-06-15 10:18', type: 'override' },
  { id: 'seed-5',  user: 'Aisha Buhazza',    action: 'Escalated transaction TXN-00103 for review', time: '2024-06-15 10:35', type: 'escalate' },
  { id: 'seed-6',  user: 'Noor Al-Ansari',   action: 'Added note to TXN-00056',                    time: '2024-06-15 11:02', type: 'note'     },
  { id: 'seed-7',  user: 'Layla Hassan',     action: 'Updated system alert thresholds',            time: '2024-06-15 11:20', type: 'admin'    },
  { id: 'seed-8',  user: 'Omar Fakhro',      action: 'Rejected transaction TXN-00144',             time: '2024-06-15 11:48', type: 'reject'   },
  { id: 'seed-9',  user: 'Layla Hassan',     action: 'Approved escalation TXN-00167',              time: '2024-06-15 12:10', type: 'approve'  },
  { id: 'seed-10', user: 'Layla Hassan',     action: 'Exported transactions report',               time: '2024-06-15 12:30', type: 'export'   },
];

const ACTION_LABEL = { approve: 'Approved', reject: 'Rejected', escalate: 'Escalated' };
const ACTION_STATUS = { approve: 'approved', reject: 'rejected', escalate: 'escalated' };
const ACTION_EVENT = {
  approve:  'Transaction approved and cleared',
  reject:   'Analyst reviewed and rejected transaction',
  escalate: 'Flagged and escalated for senior review',
};

function nowStamp() {
  return new Date().toISOString().slice(0, 16).replace('T', ' ');
}

function makeId(prefix) {
  return `${prefix}-${Date.now()}-${Math.floor(Math.random() * 100000)}`;
}

export function DataProvider({ children }) {
  // Load persisted state if present; otherwise clone the seed data so the
  // frozen module exports are never mutated.
  const persisted = loadPersisted();

  // `rawTransactions` hold the immutable base + workflow fields (status, notes).
  // Effective risk is derived from these + the active rules (see below).
  const [rawTransactions, setRawTransactions] = useState(() => persisted?.transactions || seedTransactions());
  const [rules,        setRules]        = useState(() => persisted?.rules || seedRules());
  const [watchlist,    setWatchlist]    = useState(() => persisted?.watchlist || seedWatchlist());
  const [customerStanding, setStandingState] = useState(() => persisted?.customerStanding || {});
  const [users,        setUsers]        = useState(() => persisted?.users || seedUsers());
  const [auditLogs,    setAuditLogs]    = useState(() => persisted?.auditLogs || INITIAL_AUDIT);
  const [dismissedAlerts, setDismissedAlerts] = useState(() => persisted?.dismissedAlerts || []);
  const [notificationsRead, setNotificationsRead] = useState(false);

  // ── Effective risk: rules first, then watchlist, recomputed on any change ──
  // This single derivation is what makes the app "live": toggle a rule or add
  // a blocklist entry and every score, alert, queue, and dashboard updates.
  const transactions = useMemo(() => {
    const scored = applyStanding(
      applyWatchlist(evaluateAll(rawTransactions, rules), watchlist),
      customerStanding,
    );
    // Final decorate: regenerate the AI explanation + recommendation from the
    // FINAL indicators/level so the narrative always matches what's displayed.
    return scored.map(t => ({
      ...t,
      aiExplanation: explainIndicators(t.fraudIndicators, t.riskLevel),
      recommendedAction: recommend(t.riskLevel),
    }));
  }, [rawTransactions, rules, watchlist, customerStanding]);

  // Mirror durable slices to localStorage on every change.
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        transactions: rawTransactions, rules, watchlist, customerStanding, users, auditLogs, dismissedAlerts,
      }));
    } catch { /* quota / serialization issues are non-fatal */ }
  }, [rawTransactions, rules, watchlist, customerStanding, users, auditLogs, dismissedAlerts]);

  // Reset everything back to the seeded demo data.
  const resetData = useCallback(() => {
    try { localStorage.removeItem(STORAGE_KEY); } catch { /* ignore */ }
    setRawTransactions(seedTransactions());
    setRules(seedRules());
    setWatchlist(seedWatchlist());
    setStandingState({});
    setUsers(seedUsers());
    setAuditLogs(INITIAL_AUDIT);
    setDismissedAlerts([]);
    setNotificationsRead(false);
  }, []);

  // Hidden developer helper: reset the demo dataset from the browser console
  // by running `__resetFraudGuard()`. Intentionally not surfaced in the UI.
  useEffect(() => {
    if (typeof window !== 'undefined') window.__resetFraudGuard = resetData;
  }, [resetData]);

  // ── logging ──────────────────────────────────────────────────────
  const logAction = useCallback((user, action, type) => {
    const entry = { id: makeId('LOG'), user: user || 'System', action, time: nowStamp(), type };
    setAuditLogs(prev => [entry, ...prev]);
  }, []);

  // ── transaction actions ──────────────────────────────────────────
  const reviewTransaction = useCallback((id, action, actor) => {
    const status = ACTION_STATUS[action];
    if (!status) return;
    const now = new Date().toISOString();
    // Quick decisions from the details page also advance the case + record an outcome.
    const quickOutcome = action === 'approve' ? 'legitimate'
      : action === 'reject' ? 'confirmed_fraud' : null;
    setRawTransactions(prev => prev.map(t => {
      if (t.id !== id) return t;
      return {
        ...t,
        status,
        reviewedBy: actor,
        assignee: t.assignee || actor,
        workState: action === 'escalate' ? 'assigned' : 'resolved',
        resolution: quickOutcome
          ? { outcome: quickOutcome, reasonCode: 'Quick review', note: '', resolvedBy: actor, resolvedAt: now }
          : t.resolution,
        timeline: [
          ...t.timeline,
          { time: now, event: `${ACTION_EVENT[action]} by ${actor}`, icon: action },
        ],
      };
    }));
    setNotificationsRead(false); // queue changed
    logAction(actor, `${ACTION_LABEL[action]} transaction ${id}`, action);
  }, [logAction]);

  // Import a batch of transactions (from CSV). They flow through the SAME
  // scoring pipeline, so each imported row gets a rule-driven risk score.
  const importTransactions = useCallback((rows, actor) => {
    const nowIso = new Date().toISOString();
    const stamp = Date.now().toString().slice(-6);
    const byName = new Map(CUSTOMERS.map(c => [c.name.toLowerCase(), c]));
    const built = rows.map((r, i) => {
      const cust = (r.customerName ? byName.get(String(r.customerName).trim().toLowerCase()) : null) || {};
      // Parse the date. If no time-of-day was provided, default to midday (not
      // midnight) so date-only rows don't wrongly trigger the off-hours rule.
      let dateIso = nowIso;
      if (r.date) {
        const hasTime = /\d:\d/.test(r.date);
        const d = new Date(r.date);
        if (!isNaN(d.getTime())) {
          if (!hasTime) d.setUTCHours(12, 0, 0, 0);
          dateIso = d.toISOString();
        }
      }
      return {
        id: `TXN-IMP${stamp}-${i + 1}`,
        customerId: cust.id || `CIMP-${stamp}-${i + 1}`,
        customerName: r.customerName?.trim() || cust.name || 'Unknown',
        customerEmail: cust.email || '',
        customerPhone: cust.phone || '',
        customerCity: cust.city || r.city || '',
        iban: cust.iban || r.iban || '',
        bank: cust.bank || r.bank || '',
        amount: Math.max(0, Number(r.amount) || 0),
        currency: (r.currency || 'BHD').toUpperCase(),
        country: r.country?.trim() || cust.country || 'Bahrain',
        merchant: r.merchant?.trim() || 'Unknown Merchant',
        category: r.category?.trim() || 'Money Services',
        date: dateIso,
        device: r.device?.trim() || 'Unknown Device',
        ip: r.ip?.trim() || '',
        riskScore: 0,
        riskLevel: 'low',
        status: 'pending',
        aiExplanation: '',
        fraudIndicators: [],
        recommendedAction: '',
        timeline: [
          { time: nowIso, event: 'Transaction submitted (imported)', icon: 'created' },
          { time: nowIso, event: 'Risk engine evaluated · score computed', icon: 'ai' },
          { time: nowIso, event: 'Queued for manual review', icon: 'queue' },
        ],
        analystNote: null,
        reviewedBy: null,
        assignee: null,
        workState: 'unassigned',
        caseCreatedAt: nowIso,
        resolution: null,
        imported: true,
      };
    });
    setRawTransactions(prev => [...built, ...prev]);
    setNotificationsRead(false);
    logAction(actor, `Imported ${built.length} transaction${built.length !== 1 ? 's' : ''} via CSV`, 'admin');
    return built.length;
  }, [logAction]);

  const addTransactionNote = useCallback((id, note, actor) => {
    setRawTransactions(prev => prev.map(t => {
      if (t.id !== id) return t;
      return {
        ...t,
        analystNote: note,
        timeline: [
          ...t.timeline,
          { time: new Date().toISOString(), event: `Note added by ${actor}`, icon: 'created' },
        ],
      };
    }));
    logAction(actor, `Added note to ${id}`, 'note');
  }, [logAction]);

  // ── user actions ─────────────────────────────────────────────────
  const addUser = useCallback((data, actor) => {
    const avatar = (data.name || '?')
      .split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase();
    const newUser = {
      ...data,
      id: makeId('USR'),
      avatar,
      active: true,
      password: data.password || 'Welcome123', // default if none provided
    };
    setUsers(prev => [...prev, newUser]);
    logAction(actor, `Created user account for ${data.name}`, 'admin');
  }, [logAction]);

  const updateUser = useCallback((id, data, actor) => {
    const avatar = (data.name || '?')
      .split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase();
    const patch = { ...data, avatar };
    if (!patch.password) delete patch.password; // keep existing password if left blank
    setUsers(prev => prev.map(u => (u.id === id ? { ...u, ...patch } : u)));
    logAction(actor, `Updated user account: ${data.name}`, 'admin');
  }, [logAction]);

  const toggleUserActive = useCallback((user, actor) => {
    setUsers(prev => prev.map(u => (u.id === user.id ? { ...u, active: !u.active } : u)));
    logAction(actor, `${user.active ? 'Disabled' : 'Enabled'} user account: ${user.name}`, 'admin');
  }, [logAction]);

  const deleteUser = useCallback((user, actor) => {
    setUsers(prev => prev.filter(u => u.id !== user.id));
    logAction(actor, `Deleted user account: ${user.name}`, 'admin');
  }, [logAction]);

  // ── rule actions (drive live re-scoring) ─────────────────────────
  const toggleRule = useCallback((rule, actor) => {
    setRules(prev => prev.map(r => (r.id === rule.id ? { ...r, enabled: !r.enabled } : r)));
    if (actor) logAction(actor, `${rule.enabled ? 'Disabled' : 'Enabled'} rule: ${rule.name}`, 'admin');
  }, [logAction]);

  const updateRule = useCallback((id, patch, actor) => {
    setRules(prev => prev.map(r => (r.id === id ? { ...r, ...patch } : r)));
    if (actor) {
      const r = rules.find(x => x.id === id);
      logAction(actor, `Tuned rule: ${r?.name || id}`, 'admin');
    }
  }, [logAction, rules]);

  const resetRules = useCallback((actor) => {
    setRules(seedRules());
    if (actor) logAction(actor, 'Reset detection rules to defaults', 'admin');
  }, [logAction]);

  // How many transactions a rule currently matches (for the Rules page counter)
  const ruleMatchCount = useCallback(
    (rule) => countMatches(rule, rawTransactions),
    [rawTransactions],
  );

  // ── watchlist / blocklist actions ────────────────────────────────
  const addWatchlistEntry = useCallback((data, actor) => {
    const entry = {
      id: makeId('WL'),
      kind: data.kind,
      value: data.value,
      severity: data.severity || 'watch',
      reason: data.reason || '',
      addedBy: actor || 'Unknown',
      addedAt: nowStamp(),
      active: true,
    };
    setWatchlist(prev => [entry, ...prev]);
    logAction(actor, `Added ${entry.severity === 'block' ? 'blocklist' : 'watchlist'} entry: ${entry.kind} "${entry.value}"`, 'admin');
  }, [logAction]);

  const removeWatchlistEntry = useCallback((entry, actor) => {
    setWatchlist(prev => prev.filter(w => w.id !== entry.id));
    logAction(actor, `Removed watchlist entry: ${entry.kind} "${entry.value}"`, 'admin');
  }, [logAction]);

  const toggleWatchlistEntry = useCallback((entry, actor) => {
    setWatchlist(prev => prev.map(w => (w.id === entry.id ? { ...w, active: !w.active } : w)));
    logAction(actor, `${entry.active ? 'Paused' : 'Activated'} watchlist entry: ${entry.value}`, 'admin');
  }, [logAction]);

  const watchlistMatchCount = useCallback(
    (entry) => countWatchlistMatches(entry, rawTransactions),
    [rawTransactions],
  );

  // ── customer standing (feeds risk scoring) ───────────────────────
  const setCustomerStanding = useCallback((customerId, tier, actor) => {
    setStandingState(prev => {
      const next = { ...prev };
      if (!tier || tier === 'normal') delete next[customerId];
      else next[customerId] = tier;
      return next;
    });
    logAction(actor, `Set customer ${customerId} standing to ${tier}`, 'admin');
  }, [logAction]);

  // ── case workflow actions ────────────────────────────────────────
  const claimCase = useCallback((id, actor) => {
    setRawTransactions(prev => prev.map(t =>
      (t.id === id ? { ...t, assignee: actor, workState: t.workState === 'resolved' ? t.workState : 'investigating' } : t)));
    logAction(actor, `Claimed case ${id}`, 'note');
  }, [logAction]);

  const setCaseState = useCallback((id, workState, actor) => {
    setRawTransactions(prev => prev.map(t => (t.id === id ? { ...t, workState } : t)));
    if (actor) logAction(actor, `Set case ${id} to ${workState}`, 'note');
  }, [logAction]);

  const resolveCase = useCallback((id, { outcome, reasonCode, note }, actor) => {
    const meta = OUTCOMES[outcome];
    if (!meta) return;
    const now = new Date().toISOString();
    setRawTransactions(prev => prev.map(t => {
      if (t.id !== id) return t;
      return {
        ...t,
        status: meta.maps,
        reviewedBy: actor,
        assignee: t.assignee || actor,
        workState: 'resolved',
        resolution: { outcome, reasonCode: reasonCode || meta.label, note: note || '', resolvedBy: actor, resolvedAt: now },
        timeline: [
          ...t.timeline,
          { time: now, event: `Case resolved as ${meta.label} by ${actor}`, icon: meta.maps === 'rejected' ? 'reject' : 'approve' },
        ],
      };
    }));
    setNotificationsRead(false);
    logAction(actor, `Resolved case ${id} · ${meta.label}`, meta.maps === 'rejected' ? 'reject' : 'approve');
  }, [logAction]);

  // ── alerts / notifications ───────────────────────────────────────
  const alerts = useMemo(() => transactions
    .filter(t =>
      ['high', 'critical'].includes(t.riskLevel) &&
      ['pending', 'escalated'].includes(t.status) &&
      !dismissedAlerts.includes(t.id))
    .sort((a, b) => b.riskScore - a.riskScore), [transactions, dismissedAlerts]);

  const dismissAlert = useCallback((txId, actor) => {
    setDismissedAlerts(prev => (prev.includes(txId) ? prev : [...prev, txId]));
    if (actor) logAction(actor, `Acknowledged alert for ${txId}`, 'note');
  }, [logAction]);

  const markNotificationsRead = useCallback(() => setNotificationsRead(true), []);
  const unreadCount = notificationsRead ? 0 : alerts.length;

  // ── derived stats (recomputed whenever transactions change) ──────
  const stats             = useMemo(() => getStats(transactions), [transactions]);
  const riskDistribution  = useMemo(() => getRiskDistribution(transactions), [transactions]);
  const monthlyTrend      = useMemo(() => getMonthlyTrend(transactions), [transactions]);
  const categoryBreakdown = useMemo(() => getCategoryBreakdown(transactions), [transactions]);
  const caseMetrics       = useMemo(() => computeCaseMetrics(transactions), [transactions]);

  const value = {
    // data
    transactions, users, auditLogs, alerts, rules, watchlist, customerStanding,
    // derived
    stats, riskDistribution, monthlyTrend, categoryBreakdown, caseMetrics,
    unreadCount,
    // transaction actions
    reviewTransaction, addTransactionNote, importTransactions,
    // user actions
    addUser, updateUser, toggleUserActive, deleteUser,
    // rule actions
    toggleRule, updateRule, resetRules, ruleMatchCount,
    // watchlist actions
    addWatchlistEntry, removeWatchlistEntry, toggleWatchlistEntry, watchlistMatchCount,
    // case actions
    claimCase, setCaseState, resolveCase,
    // customer standing
    setCustomerStanding,
    // alerts
    dismissAlert, markNotificationsRead,
    // logging (exposed for pages like report export)
    logAction,
    // data lifecycle
    resetData,
  };

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}

export function useData() {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error('useData must be used inside <DataProvider>');
  return ctx;
}
