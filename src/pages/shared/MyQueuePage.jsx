/**
 * My Queue · case-management workspace. Analysts/managers claim cases,
 * track SLA aging, and resolve with a reason code (which drives metrics).
 */
import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Inbox, Clock, AlertOctagon, CheckCircle2, Timer, Gauge } from 'lucide-react';
import PageHeader from '../../components/ui/PageHeader';
import StatCard   from '../../components/ui/StatCard';
import Card       from '../../components/ui/Card';
import RiskBadge  from '../../components/ui/RiskBadge';
import EmptyState from '../../components/ui/EmptyState';
import Pagination from '../../components/ui/Pagination';
import { usePaged } from '../../hooks/usePaged';
import { useData } from '../../context/DataContext';
import { useAuth } from '../../context/AuthContext';
import { slaInfo, OUTCOMES } from '../../data/cases';
import styles from './MyQueuePage.module.css';

const SLA_STYLE = {
  ontime:    { label: 'On time',  bg: 'var(--success-soft)', fg: 'var(--success-strong)' },
  'due-soon':{ label: 'Due soon', bg: 'var(--warning-soft)', fg: 'var(--warning-strong)' },
  breached:  { label: 'Breached', bg: 'var(--danger-soft)',  fg: 'var(--danger-strong)' },
  resolved:  { label: 'Resolved', bg: 'var(--surface-3)',    fg: 'var(--text-muted)' },
};
const STATE_LABEL = { unassigned: 'Unassigned', assigned: 'Assigned', investigating: 'Investigating', resolved: 'Resolved' };

function fmtAmt(n, c) {
  return new Intl.NumberFormat('en-BH', { style: 'currency', currency: c || 'BHD', maximumFractionDigits: 0 }).format(n);
}

export default function MyQueuePage() {
  const navigate = useNavigate();
  const { transactions, caseMetrics, claimCase, resolveCase } = useData();
  const { currentUser } = useAuth();
  const actor = currentUser?.name || 'Unknown';
  const base = `/${currentUser?.role || 'analyst'}/transactions`;

  const [tab, setTab] = useState('mine');
  const [target, setTarget] = useState(null); // transaction being resolved
  const [rForm, setRForm]   = useState({ outcome: 'legitimate', reasonCode: '', note: '' });

  const open = useMemo(() => transactions.filter(t => t.workState !== 'resolved'), [transactions]);
  const mine = useMemo(() => open.filter(t => t.assignee === actor), [open, actor]);
  const unassigned = useMemo(() => open.filter(t => t.workState === 'unassigned' || !t.assignee), [open]);

  const rows = useMemo(() => {
    const list = tab === 'mine' ? mine : tab === 'unassigned' ? unassigned : open;
    return [...list].sort((a, b) => b.riskScore - a.riskScore);
  }, [tab, mine, unassigned, open]);

  const { pageData, paginationProps } = usePaged(rows, 10);

  const TABS = [
    { id: 'mine',       label: `My Cases (${mine.length})` },
    { id: 'unassigned', label: `Unassigned (${unassigned.length})` },
    { id: 'open',       label: `All Open (${open.length})` },
  ];

  function openResolve(tx) {
    setTarget(tx);
    setRForm({ outcome: 'legitimate', reasonCode: '', note: '' });
  }
  function confirmResolve(e) {
    e.preventDefault();
    resolveCase(target.id, rForm, actor);
    setTarget(null);
  }

  return (
    <div className={styles.page}>
      <PageHeader title="My Queue" subtitle="قائمة القضايا · Claim, investigate, and resolve cases" />

      {/* Live operations metrics */}
      <div className={styles.summary}>
        <StatCard label="Open Cases"        value={caseMetrics.open}      icon={Inbox}        color="#0f6b63" />
        <StatCard label="SLA Breached"      value={caseMetrics.breached}  icon={AlertOctagon} color="#8c2033" />
        <StatCard label="False-Positive %"  value={`${caseMetrics.fpRate}%`} icon={Gauge}     color="#a06a12" subtitle="of resolved" />
        <StatCard label="Avg Handle Time"   value={`${caseMetrics.avgHandleHrs}h`} icon={Timer} color="#4a1d63" />
        <StatCard label="Resolved"          value={caseMetrics.resolved}  icon={CheckCircle2} color="#157a45" />
        <StatCard label="Fraud Prevented"   value={fmtAmt(caseMetrics.fraudValue, 'BHD')} icon={Clock} color="#b7791f" subtitle="confirmed" />
      </div>

      <Card bodyNoPad>
        <div className={styles.tabs}>
          {TABS.map(t => (
            <button key={t.id} className={`${styles.tab} ${tab === t.id ? styles.tabActive : ''}`} onClick={() => setTab(t.id)}>
              {t.label}
            </button>
          ))}
        </div>

        {rows.length === 0 ? (
          <EmptyState title="Nothing here" message="No cases in this view right now." />
        ) : (
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr>{['Case','Customer','Amount','Risk','SLA','State','Assignee','Actions'].map(h => (
                  <th key={h} className={styles.th}>{h}</th>
                ))}</tr>
              </thead>
              <tbody>
                {pageData.map(t => {
                  const sla = slaInfo(t);
                  const ss = SLA_STYLE[sla.state] || SLA_STYLE.ontime;
                  return (
                    <tr key={t.id} className={styles.row}>
                      <td className={`${styles.td} ${styles.mono}`}>{t.id}</td>
                      <td className={styles.td}>{t.customerName}</td>
                      <td className={`${styles.td} ${styles.bold}`}>{fmtAmt(t.amount, t.currency)}</td>
                      <td className={styles.td}><RiskBadge level={t.riskLevel} /></td>
                      <td className={styles.td}>
                        <span className={styles.slaBadge} style={{ background: ss.bg, color: ss.fg }}>{ss.label}</span>
                        <span className={styles.age}>{sla.ageHrs}h</span>
                      </td>
                      <td className={`${styles.td} ${styles.muted}`}>{STATE_LABEL[t.workState]}</td>
                      <td className={`${styles.td} ${styles.muted}`}>{t.assignee || '-'}</td>
                      <td className={styles.td}>
                        <div className={styles.actions}>
                          {/* Claim only appears for unassigned cases — you can't take a case another analyst already owns. */}
                          {!t.assignee && (
                            <button className={styles.claimBtn} onClick={() => claimCase(t.id, actor)}>Claim</button>
                          )}
                          {t.assignee === actor
                            ? <button className={styles.resolveBtn} onClick={() => openResolve(t)}>Resolve</button>
                            : !t.assignee
                              ? <button className={styles.resolveBtn} onClick={() => openResolve(t)}>Resolve</button>
                              : <span className={styles.ownedBy}>Claimed</span>}
                          <button className={styles.openBtn} onClick={() => navigate(`${base}/${t.id}`)}>Open</button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        {rows.length > 0 && <Pagination {...paginationProps} />}
      </Card>

      {/* Resolve modal */}
      {target && (
        <div className={styles.modalOverlay} onClick={() => setTarget(null)}>
          <div className={styles.modal} onClick={e => e.stopPropagation()}>
            <h3 className={styles.modalTitle}>Resolve {target.id}</h3>
            <p className={styles.modalSub}>{target.customerName} · {fmtAmt(target.amount, target.currency)}</p>
            <form onSubmit={confirmResolve} className={styles.modalForm}>
              <label className={styles.mField}>
                <span>Outcome</span>
                <div className={styles.outcomes}>
                  {Object.entries(OUTCOMES).map(([key, o]) => (
                    <button
                      type="button"
                      key={key}
                      className={`${styles.outcomeBtn} ${rForm.outcome === key ? styles.outcomeActive : ''}`}
                      onClick={() => setRForm(f => ({ ...f, outcome: key }))}
                    >
                      {o.label}
                    </button>
                  ))}
                </div>
              </label>
              <label className={styles.mField}>
                <span>Reason code</span>
                <input value={rForm.reasonCode} onChange={e => setRForm(f => ({ ...f, reasonCode: e.target.value }))} placeholder="e.g. Customer confirmed unauthorized" />
              </label>
              <label className={styles.mField}>
                <span>Note (optional)</span>
                <textarea rows={3} value={rForm.note} onChange={e => setRForm(f => ({ ...f, note: e.target.value }))} placeholder="Add context…" />
              </label>
              <div className={styles.modalBtns}>
                <button type="button" className={styles.cancelBtn} onClick={() => setTarget(null)}>Cancel</button>
                <button type="submit" className={styles.confirmBtn}>Resolve case</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
