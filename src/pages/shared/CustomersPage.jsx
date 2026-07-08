/**
 * Customers directory · searchable list; entry point to Customer 360.
 */
import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search } from 'lucide-react';
import PageHeader from '../../components/ui/PageHeader';
import Card       from '../../components/ui/Card';
import RiskBadge  from '../../components/ui/RiskBadge';
import EmptyState from '../../components/ui/EmptyState';
import Pagination from '../../components/ui/Pagination';
import { usePaged } from '../../hooks/usePaged';
import { useData } from '../../context/DataContext';
import { useAuth } from '../../context/AuthContext';
import { CUSTOMERS } from '../../data/customers';
import { getCustomerSummary, TIERS } from '../../data/customerInsights';
import { riskLevelFromScore } from '../../data/rules';
import styles from './CustomersPage.module.css';

const TONE = {
  success: { bg: 'var(--success-soft)', fg: 'var(--success-strong)' },
  warning: { bg: 'var(--warning-soft)', fg: 'var(--warning-strong)' },
  danger:  { bg: 'var(--danger-soft)',  fg: 'var(--danger-strong)' },
  muted:   { bg: 'var(--surface-3)',    fg: 'var(--text-muted)' },
};

export default function CustomersPage() {
  const navigate = useNavigate();
  const { transactions, customerStanding } = useData();
  const { currentUser } = useAuth();
  const base = `/${currentUser?.role || 'analyst'}/customers`;
  const [search, setSearch] = useState('');

  const rows = useMemo(() => {
    return CUSTOMERS.map(c => {
      const s = getCustomerSummary(c.id, transactions);
      return { ...c, ...s, tier: customerStanding[c.id] || 'normal' };
    }).sort((a, b) => b.flagged - a.flagged || b.max - a.max);
  }, [transactions, customerStanding]);

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    return rows.filter(r => !q ||
      r.name.toLowerCase().includes(q) ||
      r.country.toLowerCase().includes(q) ||
      r.bank.toLowerCase().includes(q) ||
      r.id.toLowerCase().includes(q));
  }, [rows, search]);

  const { pageData, paginationProps } = usePaged(filtered, 10);

  return (
    <div className={styles.page}>
      <PageHeader title="Customers" subtitle="العملاء · Search accounts and open a full 360° profile" />

      <Card bodyNoPad>
        <div className={styles.toolbar}>
          <div className={styles.searchBox}>
            <Search size={15} className={styles.searchIcon} />
            <input className={styles.searchInput} placeholder="Search by name, country, bank…" value={search} onChange={e => setSearch(e.target.value)} />
          </div>
          <span className={styles.count}>{filtered.length} customers</span>
        </div>

        {filtered.length === 0 ? (
          <EmptyState title="No customers found" message="Try a different search." />
        ) : (
          <>
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr>{['Customer','Country','Bank','Txns','Flagged','Peak Risk','Standing'].map(h => (
                  <th key={h} className={styles.th}>{h}</th>
                ))}</tr>
              </thead>
              <tbody>
                {pageData.map(r => {
                  const tone = TONE[TIERS[r.tier]?.tone] || TONE.muted;
                  return (
                    <tr key={r.id} className={styles.row} onClick={() => navigate(`${base}/${r.id}`)}>
                      <td className={styles.td}>
                        <div className={styles.custCell}>
                          <div className={styles.avatar}>{r.name.split(' ').map(n => n[0]).join('').slice(0, 2)}</div>
                          <div>
                            <p className={styles.custName}>{r.name}</p>
                            <p className={styles.custId}>{r.id}{r.repeatOffender > 0 ? ` · ${r.repeatOffender} prior` : ''}</p>
                          </div>
                        </div>
                      </td>
                      <td className={styles.td}>{r.country}</td>
                      <td className={`${styles.td} ${styles.muted}`}>{r.bank}</td>
                      <td className={styles.td}>{r.count}</td>
                      <td className={`${styles.td} ${styles.bold}`}>{r.flagged}</td>
                      <td className={styles.td}><RiskBadge level={riskLevelFromScore(r.max)} /></td>
                      <td className={styles.td}>
                        <span className={styles.tierBadge} style={{ background: tone.bg, color: tone.fg }}>
                          {TIERS[r.tier]?.label || 'Normal'}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <Pagination {...paginationProps} />
          </>
        )}
      </Card>
    </div>
  );
}
