/**
 * Audit Logs page · full activity log.
 */
import { useState } from 'react';
import { Search, Download } from 'lucide-react';
import PageHeader from '../../components/ui/PageHeader';
import Card       from '../../components/ui/Card';
import Pagination from '../../components/ui/Pagination';
import { usePaged } from '../../hooks/usePaged';
import { useData } from '../../context/DataContext';
import styles     from './AuditLogsPage.module.css';

function exportCsv(rows, filename) {
  const csv = rows.map(r => r.map(cell => {
    const s = String(cell ?? '');
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  }).join(',')).join('\n');
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }));
  const a = Object.assign(document.createElement('a'), { href: url, download: filename });
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

const TYPE_STYLES = {
  approve: { bg:'var(--success-soft)',  color:'var(--success-strong)',  label:'Approve' },
  reject:  { bg:'var(--danger-soft)',   color:'var(--danger-strong)',   label:'Reject'  },
  admin:   { bg:'var(--warning-soft)',  color:'var(--warning-strong)',  label:'Admin'   },
  override:{ bg:'var(--critical-soft)', color:'var(--critical-strong)', label:'Override'},
  escalate:{ bg:'var(--primary-soft)',  color:'var(--primary-onsoft)',  label:'Escalate'},
  note:    { bg:'var(--surface-3)',     color:'var(--text-muted)',      label:'Note'    },
  export:  { bg:'var(--accent-soft)',   color:'var(--warning-strong)',  label:'Export'  },
};

export default function AuditLogsPage() {
  const { auditLogs } = useData();
  const [search,   setSearch]   = useState('');
  const [typeFilter, setTypeFilter] = useState('all');

  const filtered = auditLogs.filter(l => {
    const q = search.toLowerCase();
    const matchQ = !q || l.user.toLowerCase().includes(q) || l.action.toLowerCase().includes(q);
    const matchT = typeFilter === 'all' || l.type === typeFilter;
    return matchQ && matchT;
  });

  const { pageData, paginationProps } = usePaged(filtered, 10);
  const rowOffset = (paginationProps.page - 1) * paginationProps.pageSize;

  function handleExport() {
    const rows = [['User','Action','Type','Timestamp'],
      ...filtered.map(l => [l.user, l.action, l.type, l.time])];
    exportCsv(rows, `fraudguard-audit-log-${new Date().toISOString().slice(0, 10)}.csv`);
  }

  return (
    <div className={styles.page}>
      <PageHeader
        title="Audit Logs"
        subtitle="Complete record of all user actions"
        actions={
          <button className={styles.exportBtn} onClick={handleExport}><Download size={15} /> Export</button>
        }
      />

      <Card>
        <div className={styles.toolbar}>
          <div className={styles.searchBox}>
            <Search size={15} className={styles.searchIcon} />
            <input className={styles.searchInput} placeholder="Search logs…" value={search} onChange={e => setSearch(e.target.value)} />
          </div>
          <select className={styles.select} value={typeFilter} onChange={e => setTypeFilter(e.target.value)}>
            <option value="all">All Types</option>
            {Object.keys(TYPE_STYLES).map(t => (
              <option key={t} value={t}>{TYPE_STYLES[t].label}</option>
            ))}
          </select>
        </div>

        <table className={styles.table}>
          <thead>
            <tr>{['#','User','Action','Type','Timestamp'].map(h=>(
              <th key={h} className={styles.th}>{h}</th>
            ))}</tr>
          </thead>
          <tbody>
            {pageData.map((log, i) => {
              const ts = TYPE_STYLES[log.type] || TYPE_STYLES.note;
              return (
                <tr key={log.id} className={styles.row}>
                  <td className={`${styles.td} ${styles.muted}`}>{rowOffset + i + 1}</td>
                  <td className={`${styles.td} ${styles.bold}`}>{log.user}</td>
                  <td className={styles.td}>{log.action}</td>
                  <td className={styles.td}>
                    <span className={styles.typeBadge} style={{ background: ts.bg, color: ts.color }}>{ts.label}</span>
                  </td>
                  <td className={`${styles.td} ${styles.muted}`}>{log.time}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <Pagination {...paginationProps} />
      </Card>
    </div>
  );
}
