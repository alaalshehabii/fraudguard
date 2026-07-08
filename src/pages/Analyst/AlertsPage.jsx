/**
 * Alerts page · list of fraud alerts with severity badges and filters.
 */
import { useState, useMemo } from 'react';
import { Search, Bell, Check } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import PageHeader  from '../../components/ui/PageHeader';
import Card        from '../../components/ui/Card';
import RiskBadge   from '../../components/ui/RiskBadge';
import EmptyState  from '../../components/ui/EmptyState';
import { useData } from '../../context/DataContext';
import { useAuth } from '../../context/AuthContext';
import styles from './AlertsPage.module.css';

function fmt(d) {
  return new Date(d).toLocaleDateString('en-GB', { day:'2-digit', month:'short', year:'numeric' });
}
function fmtAmt(n, c) {
  return new Intl.NumberFormat('en-US',{ style:'currency', currency:c, maximumFractionDigits:0 }).format(n);
}

export default function AlertsPage() {
  const navigate = useNavigate();
  const { alerts, dismissAlert } = useData();
  const { currentUser } = useAuth();
  const base = `/${currentUser?.role || 'analyst'}/transactions`;
  const [search,  setSearch]  = useState('');
  const [severity, setSeverity] = useState('all');

  // Map live transactions into alert view-models
  const alertItems = useMemo(() => alerts.map(t => ({
    id:       `ALT-${t.id}`,
    txId:     t.id,
    type:     t.riskLevel === 'critical' ? 'Critical Fraud Alert' : 'High Risk Transaction',
    customer: t.customerName,
    merchant: t.merchant,
    amount:   t.amount,
    currency: t.currency,
    country:  t.country,
    riskLevel:t.riskLevel,
    riskScore:t.riskScore,
    date:     t.date,
    summary:  t.aiExplanation,
    status:   t.status,
  })), [alerts]);

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    return alertItems.filter(a => {
      const matchQ   = !q || a.customer.toLowerCase().includes(q) || a.merchant.toLowerCase().includes(q) || a.txId.toLowerCase().includes(q);
      const matchSev = severity === 'all' || a.riskLevel === severity;
      return matchQ && matchSev;
    });
  }, [alertItems, search, severity]);

  return (
    <div className={styles.page}>
      <PageHeader
        title="Fraud Alerts"
        subtitle={`${alertItems.length} active alerts requiring attention`}
      />

      <Card>
        <div className={styles.toolbar}>
          <div className={styles.searchBox}>
            <Search size={15} className={styles.searchIcon} />
            <input
              className={styles.searchInput}
              placeholder="Search alerts…"
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>
          <select className={styles.select} value={severity} onChange={e => setSeverity(e.target.value)}>
            <option value="all">All Severity</option>
            <option value="high">High</option>
            <option value="critical">Critical</option>
          </select>
        </div>

        {filtered.length === 0
          ? <EmptyState title="No alerts found" message="No alerts match your current filters." />
          : (
            <div className={styles.alertList}>
              {filtered.map(a => (
                <div key={a.id} className={`${styles.alertItem} ${styles[a.riskLevel]}`}>
                  <div className={styles.alertIcon}>
                    <Bell size={18} />
                  </div>
                  <div className={styles.alertBody}>
                    <div className={styles.alertTop}>
                      <span className={styles.alertType}>{a.type}</span>
                      <RiskBadge level={a.riskLevel} />
                      <span className={styles.alertDate}>{fmt(a.date)}</span>
                    </div>
                    <p className={styles.alertCustomer}>{a.customer} · {a.merchant}</p>
                    <p className={styles.alertSummary}>{a.summary}</p>
                    <div className={styles.alertFooter}>
                      <span className={styles.alertAmount}>{fmtAmt(a.amount, a.currency)}</span>
                      <span className={styles.alertCountry}>{a.country}</span>
                      <span className={styles.alertScore}>Risk: {a.riskScore}</span>
                      <button
                        className={styles.alertBtn}
                        onClick={() => navigate(`${base}/${a.txId}`)}
                      >
                        Investigate →
                      </button>
                      <button
                        className={styles.alertBtn}
                        onClick={() => dismissAlert(a.txId, currentUser?.name)}
                        title="Acknowledge and remove from the alert list"
                      >
                        <Check size={13} /> Acknowledge
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
      </Card>
    </div>
  );
}
