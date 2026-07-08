/**
 * Transaction Details page.
 * Shows full information, AI explanation, timeline, notes, and action buttons.
 */
import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft, Gauge, Clock, User, CreditCard, Globe, MapPin,
  Smartphone, AlertTriangle, CheckCircle, XCircle, ArrowUpCircle,
  ShieldAlert, MessageSquare, Building2, Ban, FileDown,
} from 'lucide-react';
import RiskBadge   from '../../components/ui/RiskBadge';
import StatusBadge from '../../components/ui/StatusBadge';
import Card        from '../../components/ui/Card';
import { useData } from '../../context/DataContext';
import { useAuth } from '../../context/AuthContext';
import { printTransactionReport } from '../../utils/printReport';
import styles from './TransactionDetails.module.css';

const ICON_MAP = {
  created:  Clock,
  ai:       Gauge,
  queue:    Clock,
  escalate: ArrowUpCircle,
  reject:   XCircle,
  approve:  CheckCircle,
};

function fmt(d) {
  return new Date(d).toLocaleString('en-GB', {
    day: '2-digit', month: 'short', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  });
}
function fmtAmt(n, ccy) {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: ccy }).format(n);
}

export default function TransactionDetails() {
  const { id }    = useParams();
  const navigate  = useNavigate();
  const { transactions, reviewTransaction, addTransactionNote, addWatchlistEntry, watchlist } = useData();
  const { currentUser } = useAuth();
  const actor = currentUser?.name || 'Unknown user';

  const [note, setNote]     = useState('');
  const [saved, setSaved]   = useState(false);
  const [actionMsg, setActionMsg] = useState('');

  // Is this attribute already on the active blocklist?
  function isBlocked(kind, value) {
    if (!value) return false;
    const v = String(value).trim().toLowerCase();
    return watchlist.some(w => w.active && w.severity === 'block' && w.kind === kind
      && String(w.value).trim().toLowerCase() === v);
  }
  function quickBlock(kind, value) {
    if (!value || isBlocked(kind, value)) return;
    addWatchlistEntry({ kind, value, severity: 'block', reason: `Blocked from ${id}` }, actor);
    setActionMsg(`Blocked ${kind} "${value}" — matching transactions are now flagged.`);
  }
  function blockAll(tx) {
    const items = [['iban', tx.iban], ['device', tx.device], ['ip', tx.ip]]
      .filter(([k, val]) => val && !isBlocked(k, val));
    if (!items.length) { setActionMsg('All of this transaction\'s attributes are already blocked.'); return; }
    items.forEach(([k, val]) => addWatchlistEntry({ kind: k, value: val, severity: 'block', reason: `Blocked from ${id}` }, actor));
    setActionMsg(`Blocked ${items.length} attribute${items.length !== 1 ? 's' : ''} from ${tx.id}.`);
  }

  const tx = transactions.find(t => t.id === id);

  if (!tx) {
    return (
      <div className={styles.notFound}>
        <ShieldAlert size={40} color="#8c2033" />
        <p>Transaction <strong>{id}</strong> not found.</p>
        <button className={styles.backBtn} onClick={() => navigate(-1)}>← Go back</button>
      </div>
    );
  }

  // Theme-aware risk colours (flip light/dark automatically).
  const RISK_VARS = {
    low:      { strong: 'var(--success-strong)',  base: 'var(--success)',  soft: 'var(--success-soft)' },
    medium:   { strong: 'var(--warning-strong)',  base: 'var(--warning)',  soft: 'var(--warning-soft)' },
    high:     { strong: 'var(--danger-strong)',   base: 'var(--danger)',   soft: 'var(--danger-soft)' },
    critical: { strong: 'var(--critical-strong)', base: 'var(--critical)', soft: 'var(--critical-soft)' },
  };
  const rv = RISK_VARS[tx.riskLevel] || RISK_VARS.low;

  function handleAction(action) {
    const labels = { approve: 'approved', reject: 'rejected', escalate: 'escalated for senior review' };
    reviewTransaction(tx.id, action, actor);
    setActionMsg(`Transaction ${tx.id} has been ${labels[action]}.`);
  }

  function handleNote(e) {
    e.preventDefault();
    if (!note.trim()) return;
    addTransactionNote(tx.id, note.trim(), actor);
    setNote('');
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  }

  return (
    <div className={styles.page}>
      {/* ── Back + header ── */}
      <div className={styles.topRow}>
        <button className={styles.backBtn} onClick={() => navigate(-1)}>
          <ArrowLeft size={16} /> Back
        </button>
        <div className={styles.topRight}>
          <button className={styles.reportBtn} onClick={() => printTransactionReport(tx)}>
            <FileDown size={15} /> Generate Report
          </button>
          <RiskBadge level={tx.riskLevel} />
          <StatusBadge status={tx.status} />
        </div>
      </div>

      <div className={styles.titleRow}>
        <div>
          <h1 className={styles.title}>{tx.id}</h1>
          <p className={styles.subtitle}>{tx.merchant} · {fmt(tx.date)}</p>
        </div>
        <div className={styles.amountBlock} style={{ borderColor: rv.base }}>
          <p className={styles.amountLabel}>Amount</p>
          <p className={styles.amountValue} style={{ color: rv.strong }}>
            {fmtAmt(tx.amount, tx.currency)}
          </p>
        </div>
      </div>

      {/* ── Action message ── */}
      {actionMsg && (
        <div className={styles.actionMsg}>
          <CheckCircle size={16} /> {actionMsg}
        </div>
      )}

      <div className={styles.grid}>
        {/* ── Left column ── */}
        <div className={styles.left}>

          {/* Customer info */}
          <Card
            title="Customer Information"
            subtitle="Account holder details"
            actions={
              <button
                className={styles.view360Btn}
                onClick={() => navigate(`/${currentUser?.role || 'analyst'}/customers/${tx.customerId}`)}
              >
                View 360 →
              </button>
            }
          >
            <div className={styles.infoGrid}>
              <InfoRow icon={User}       label="Name"     value={tx.customerName} />
              <InfoRow icon={CreditCard} label="IBAN"     value={tx.iban} mono />
              <InfoRow icon={Building2}  label="Bank"     value={tx.bank} />
              <InfoRow icon={Globe}      label="Country"  value={tx.country} />
              <InfoRow icon={MapPin}     label="City"     value={tx.customerCity} />
              <InfoRow icon={MessageSquare} label="Email" value={tx.customerEmail} />
              <InfoRow icon={Smartphone} label="Phone"   value={tx.customerPhone} />
            </div>
          </Card>

          {/* Transaction info */}
          <Card title="Transaction Details" subtitle="Full transaction record">
            <div className={styles.infoGrid}>
              <InfoRow icon={CreditCard} label="Transaction ID" value={tx.id} mono />
              <InfoRow icon={Building2}  label="Merchant"       value={tx.merchant} />
              <InfoRow icon={Globe}      label="Category"       value={tx.category} />
              <InfoRow icon={Smartphone} label="Device"         value={tx.device} />
              <InfoRow icon={Globe}      label="IP Address"     value={tx.ip} mono />
              <InfoRow icon={Clock}      label="Date & Time"    value={fmt(tx.date)} />
              <InfoRow icon={User}       label="Reviewed By"    value={tx.reviewedBy || '-'} />
            </div>
          </Card>

          {/* Fraud indicators */}
          <Card title="Fraud Indicators">
            <div className={styles.indicators}>
              {tx.fraudIndicators.map(ind => (
                <div key={ind} className={styles.indicator}>
                  <AlertTriangle size={14} color="#a06a12" />
                  <span>{ind}</span>
                </div>
              ))}
            </div>
            <div className={styles.riskMeter}>
              <div className={styles.riskMeterLabel}>
                <span>Risk Score</span>
                <strong style={{ color: rv.strong }}>{tx.riskScore} / 100</strong>
              </div>
              <div className={styles.riskBar}>
                <div
                  className={styles.riskFill}
                  style={{ width: `${tx.riskScore}%`, background: rv.base }}
                />
              </div>
            </div>
          </Card>
        </div>

        {/* ── Right column ── */}
        <div className={styles.right}>

          {/* Risk analysis */}
          <Card title="Risk Analysis" subtitle="Why this transaction was scored">
            <div className={styles.aiCard}>
              <div className={styles.aiHeader}>
                <Gauge size={20} color="#0f6b63" />
                <span className={styles.aiLabel}>FraudGuard Detection Engine</span>
                <span className={styles.aiScore} style={{ background: rv.soft, color: rv.strong }}>
                  Score: {tx.riskScore}
                </span>
              </div>
              <p className={styles.aiText}>{tx.aiExplanation}</p>
              <div className={styles.recommended}>
                <p className={styles.recommendedLabel}>Recommended Action</p>
                <p className={styles.recommendedText}>{tx.recommendedAction}</p>
              </div>
            </div>
          </Card>

          {/* Timeline */}
          <Card title="Transaction Timeline" subtitle="Audit trail">
            <div className={styles.timeline}>
              {tx.timeline.map((event, i) => {
                const Icon = ICON_MAP[event.icon] || Clock;
                return (
                  <div key={i} className={styles.timelineItem}>
                    <div className={styles.timelineLine}>
                      <div className={styles.timelineDot}><Icon size={12} /></div>
                      {i < tx.timeline.length - 1 && <div className={styles.timelineConnector} />}
                    </div>
                    <div className={styles.timelineContent}>
                      <p className={styles.timelineEvent}>{event.event}</p>
                      <p className={styles.timelineTime}>{fmt(event.time)}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>

          {/* Analyst note */}
          <Card title="Analyst Notes">
            {tx.analystNote && (
              <div className={styles.existingNote}>
                <MessageSquare size={14} />
                <p>{tx.analystNote}</p>
              </div>
            )}
            <form onSubmit={handleNote} className={styles.noteForm}>
              <textarea
                className={styles.noteInput}
                placeholder="Add a note about this transaction…"
                value={note}
                onChange={e => setNote(e.target.value)}
                rows={3}
              />
              <button type="submit" className={styles.noteBtn}>
                {saved ? '✓ Saved' : 'Add Note'}
              </button>
            </form>
          </Card>

          {/* Action buttons · available while a decision is still open */}
          {['pending', 'escalated'].includes(tx.status) && (
            <Card title="Review Actions">
              <div className={styles.actions}>
                <button className={styles.approveBtn} onClick={() => handleAction('approve')}>
                  <CheckCircle size={16} /> Approve
                </button>
                <button className={styles.rejectBtn} onClick={() => handleAction('reject')}>
                  <XCircle size={16} /> Reject
                </button>
                {tx.status !== 'escalated' && currentUser?.role === 'analyst' && (
                  <button className={styles.escalateBtn} onClick={() => handleAction('escalate')}>
                    <ArrowUpCircle size={16} /> Escalate
                  </button>
                )}
              </div>
            </Card>
          )}

          {/* Quick block · blocklist any/all of this transaction's attributes */}
          <Card
            title="Quick Block"
            subtitle="Block this transaction's attributes — each is independent"
            actions={<button className={styles.blockAllBtn} onClick={() => blockAll(tx)}>Block all</button>}
          >
            <div className={styles.quickBlock}>
              {[
                { kind: 'iban',   label: 'IBAN',   value: tx.iban },
                { kind: 'device', label: 'Device', value: tx.device },
                { kind: 'ip',     label: 'IP',     value: tx.ip },
              ].map(({ kind, label, value }) => {
                const blocked = isBlocked(kind, value);
                const empty = !value;
                return (
                  <button
                    key={kind}
                    className={`${styles.blockBtn} ${blocked ? styles.blockBtnDone : ''}`}
                    disabled={blocked || empty}
                    onClick={() => quickBlock(kind, value)}
                  >
                    {blocked ? <CheckCircle size={15} /> : <Ban size={15} />}
                    {blocked ? `${label} blocked` : empty ? `No ${label}` : `Block ${label}`}
                  </button>
                );
              })}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}

function InfoRow({ icon: Icon, label, value, mono }) {
  return (
    <div className={styles.infoRow}>
      <div className={styles.infoIcon}><Icon size={14} /></div>
      <span className={styles.infoLabel}>{label}</span>
      <span className={`${styles.infoValue} ${mono ? styles.infoMono : ''}`}>{value}</span>
    </div>
  );
}
