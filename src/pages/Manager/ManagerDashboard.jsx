/**
 * Manager Dashboard · team KPIs, escalations queue, analyst performance, fraud trends.
 */
import {
  LineChart, Line, XAxis, YAxis,
  CartesianGrid, Tooltip, Legend, ResponsiveContainer,
} from 'recharts';
import {
  AlertTriangle, CheckCircle, Clock,
  TrendingUp, ArrowUpCircle, FileText,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import StatCard    from '../../components/ui/StatCard';
import Card        from '../../components/ui/Card';
import RiskBadge   from '../../components/ui/RiskBadge';
import StatusBadge from '../../components/ui/StatusBadge';
import PageHeader  from '../../components/ui/PageHeader';
import { useData } from '../../context/DataContext';
import styles from './ManagerDashboard.module.css';

function fmt(d) {
  return new Date(d).toLocaleDateString('en-GB', { day:'2-digit', month:'short' });
}
function fmtAmt(n, c) {
  return new Intl.NumberFormat('en-US',{style:'currency',currency:c,maximumFractionDigits:0}).format(n);
}

export default function ManagerDashboard() {
  const navigate = useNavigate();
  const {
    transactions,
    stats,
    monthlyTrend: trend,
  } = useData();

  const escalated = transactions
    .filter(t => t.status === 'escalated')
    .sort((a,b) => b.riskScore - a.riskScore)
    .slice(0, 8);

  const pending = transactions.filter(t => t.status === 'pending').length;

  return (
    <div className={styles.page}>
      <PageHeader
        title="Manager Dashboard"
        subtitle="Team oversight and final approval queue"
        actions={
          <button className={styles.primaryBtn} onClick={() => navigate('/manager/transactions')}>
            <ArrowUpCircle size={15} /> Escalations Queue
          </button>
        }
      />

      {/* KPIs */}
      <div className={styles.statsGrid}>
        <StatCard label="Total Transactions" value={stats.total}     icon={FileText}       color="#3b82f6" />
        <StatCard label="Pending Review"     value={pending}         icon={Clock}          color="#f59e0b" />
        <StatCard label="Escalated"          value={stats.escalated} icon={ArrowUpCircle}  color="#7c3aed" />
        <StatCard label="Flagged"            value={stats.flagged}   icon={AlertTriangle}  color="#ef4444" />
        <StatCard label="Approved"           value={stats.approved}  icon={CheckCircle}    color="#10b981" />
        <StatCard label="Avg Risk Score"     value={stats.avgRisk}   icon={TrendingUp}     color="#0ea5e9" subtitle="out of 100" />
      </div>

      {/* One focused chart */}
      <Card title="Fraud Trend" subtitle="Monthly transaction trend">
        <ResponsiveContainer width="100%" height={240}>
          <LineChart data={trend} margin={{ top:5, right:10, left:-20, bottom:0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
            <XAxis dataKey="month" tick={{ fontSize: 11, fill: 'var(--text-muted)' }} />
            <YAxis tick={{ fontSize: 11, fill: 'var(--text-muted)' }} />
            <Tooltip contentStyle={{ fontSize: 12, borderRadius: 10, background: 'var(--surface)', border: '1px solid var(--border)', color: 'var(--text)', boxShadow: 'var(--shadow-md)' }} />
            <Legend wrapperStyle={{ fontSize:12 }} />
            <Line type="monotone" dataKey="total"   name="Total"   stroke="#3b82f6" strokeWidth={2} dot={false} />
            <Line type="monotone" dataKey="flagged" name="Flagged" stroke="#ef4444" strokeWidth={2} dot={false} />
          </LineChart>
        </ResponsiveContainer>
      </Card>

      {/* Escalation queue */}
      <Card
        title="Escalations Queue"
        subtitle="Transactions escalated for manager review"
        actions={<button className={styles.linkBtn} onClick={() => navigate('/manager/transactions')}>View all →</button>}
      >
        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <thead>
              <tr>
                {['ID','Customer','Amount','Risk','Status','Date','Action'].map(h=>(
                  <th key={h} className={styles.th}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {escalated.map(t => (
                <tr key={t.id} className={styles.row}>
                  <td className={`${styles.td} ${styles.mono}`}>{t.id}</td>
                  <td className={styles.td}>{t.customerName}</td>
                  <td className={`${styles.td} ${styles.bold}`}>{fmtAmt(t.amount, t.currency)}</td>
                  <td className={styles.td}><RiskBadge level={t.riskLevel} /></td>
                  <td className={styles.td}><StatusBadge status={t.status} /></td>
                  <td className={`${styles.td} ${styles.muted}`}>{fmt(t.date)}</td>
                  <td className={styles.td}>
                    <button className={styles.viewBtn} onClick={() => navigate(`/manager/transactions/${t.id}`)}>Review</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
