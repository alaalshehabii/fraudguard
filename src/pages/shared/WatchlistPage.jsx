/**
 * Watchlist / Blocklist · add bad IBANs, devices, IPs, countries, merchants,
 * or customers. Entries re-flag matching transactions instantly.
 */
import { useState } from 'react';
import { ShieldBan, Eye, Ban, Plus, Trash2, ListChecks } from 'lucide-react';
import PageHeader from '../../components/ui/PageHeader';
import StatCard   from '../../components/ui/StatCard';
import Card       from '../../components/ui/Card';
import EmptyState from '../../components/ui/EmptyState';
import Pagination from '../../components/ui/Pagination';
import { usePaged } from '../../hooks/usePaged';
import { useData } from '../../context/DataContext';
import { useAuth } from '../../context/AuthContext';
import { WATCH_KINDS } from '../../data/watchlist';
import styles from './WatchlistPage.module.css';

const KIND_LABEL = {
  iban: 'IBAN', device: 'Device', ip: 'IP address',
  country: 'Country', merchant: 'Merchant', customer: 'Customer',
};

export default function WatchlistPage() {
  const { watchlist, addWatchlistEntry, removeWatchlistEntry, toggleWatchlistEntry, watchlistMatchCount, transactions } = useData();
  const { currentUser } = useAuth();
  const actor = currentUser?.name || 'Unknown';

  const [form, setForm] = useState({ kind: 'iban', value: '', severity: 'watch', reason: '' });

  const blockedCount = watchlist.filter(w => w.severity === 'block' && w.active).length;
  const watchedCount = watchlist.filter(w => w.severity === 'watch' && w.active).length;
  const flaggedTxns  = transactions.filter(t => t.watchHit).length;

  const { pageData, paginationProps } = usePaged(watchlist, 10);

  function submit(e) {
    e.preventDefault();
    if (!form.value.trim()) return;
    addWatchlistEntry({ ...form, value: form.value.trim() }, actor);
    setForm({ kind: form.kind, value: '', severity: form.severity, reason: '' });
  }

  return (
    <div className={styles.page}>
      <PageHeader
        title="Watchlist & Blocklist"
        subtitle="قائمة المراقبة · Flag bad actors · matching transactions re-score instantly"
      />

      <div className={styles.summary}>
        <StatCard label="Active Entries" value={watchlist.filter(w => w.active).length} icon={ListChecks} color="#0f6b63" />
        <StatCard label="Blocklisted"    value={blockedCount} icon={Ban}        color="#8c2033" />
        <StatCard label="Watched"        value={watchedCount} icon={Eye}        color="#a06a12" />
        <StatCard label="Txns Flagged"   value={flaggedTxns}  icon={ShieldBan}  color="#4a1d63" subtitle="by watchlist" />
      </div>

      {/* Add entry */}
      <Card title="Add Entry" subtitle="Block or watch a value across all transactions">
        <form className={styles.form} onSubmit={submit}>
          <label className={styles.field}>
            <span>Type</span>
            <select value={form.kind} onChange={e => setForm(f => ({ ...f, kind: e.target.value }))}>
              {WATCH_KINDS.map(k => <option key={k} value={k}>{KIND_LABEL[k]}</option>)}
            </select>
          </label>
          <label className={`${styles.field} ${styles.grow}`}>
            <span>Value</span>
            <input
              value={form.value}
              onChange={e => setForm(f => ({ ...f, value: e.target.value }))}
              placeholder={form.kind === 'country' ? 'e.g. Russia' : form.kind === 'ip' ? 'e.g. 185.220.101.45' : 'Enter value…'}
            />
          </label>
          <label className={styles.field}>
            <span>Severity</span>
            <select value={form.severity} onChange={e => setForm(f => ({ ...f, severity: e.target.value }))}>
              <option value="watch">Watch (+20 risk)</option>
              <option value="block">Block (critical)</option>
            </select>
          </label>
          <label className={`${styles.field} ${styles.grow}`}>
            <span>Reason</span>
            <input value={form.reason} onChange={e => setForm(f => ({ ...f, reason: e.target.value }))} placeholder="Why?" />
          </label>
          <button type="submit" className={styles.addBtn}><Plus size={15} /> Add</button>
        </form>
      </Card>

      {/* Entries */}
      <Card title="Entries" bodyNoPad>
        {watchlist.length === 0 ? (
          <EmptyState title="No entries yet" message="Add an IBAN, device, IP, or country to start flagging." />
        ) : (
          <div className={styles.list}>
            {pageData.map(w => (
              <div key={w.id} className={`${styles.entry} ${w.active ? '' : styles.inactive}`}>
                <span className={styles.kindBadge}>{KIND_LABEL[w.kind]}</span>
                <div className={styles.entryMain}>
                  <span className={styles.entryValue}>{w.value}</span>
                  {w.reason && <span className={styles.entryReason}>{w.reason}</span>}
                  <span className={styles.entryMeta}>Added by {w.addedBy} · {w.addedAt}</span>
                </div>
                <span
                  className={styles.sevBadge}
                  style={{
                    background: w.severity === 'block' ? 'var(--danger-soft)' : 'var(--warning-soft)',
                    color: w.severity === 'block' ? 'var(--danger-strong)' : 'var(--warning-strong)',
                  }}
                >
                  {w.severity === 'block' ? 'Block' : 'Watch'}
                </span>
                <span className={styles.matchPill}>Matches <strong>{watchlistMatchCount(w)}</strong></span>
                <button
                  className={`${styles.toggle} ${w.active ? styles.toggleOn : ''}`}
                  role="switch" aria-checked={w.active}
                  onClick={() => toggleWatchlistEntry(w, actor)}
                  title={w.active ? 'Pause' : 'Activate'}
                >
                  <span className={styles.toggleThumb} />
                </button>
                <button className={styles.removeBtn} onClick={() => removeWatchlistEntry(w, actor)} aria-label="Remove entry">
                  <Trash2 size={15} />
                </button>
              </div>
            ))}
          </div>
        )}
        {watchlist.length > 0 && <Pagination {...paginationProps} />}
      </Card>
    </div>
  );
}
