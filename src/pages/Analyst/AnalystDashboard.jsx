/**
 * Analyst Dashboard · KPIs + charts + recent transactions
 */
import {
  Activity, AlertTriangle, CheckCircle, XCircle,
  Clock, TrendingUp, FileText,
} from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Cell, LabelList, ResponsiveContainer, Tooltip } from 'recharts';
import { useNavigate } from 'react-router-dom';
import StatCard   from '../../components/ui/StatCard';
import Card       from '../../components/ui/Card';
import RiskBadge  from '../../components/ui/RiskBadge';
import StatusBadge from '../../components/ui/StatusBadge';
import PageHeader from '../../components/ui/PageHeader';
import { useData } from '../../context/DataContext';
import styles from './AnalystDashboard.module.css';

function fmt(d) {
  return new Date(d).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' });
}
function fmtAmt(n, ccy) {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: ccy, maximumFractionDigits: 0 }).format(n);
}

// Slice colours aligned with the app's risk levels.
const RISK_COLORS = { Low: '#157a45', Medium: '#a06a12', High: '#8c2033', Critical: '#4a1d63' };

export default function AnalystDashboard() {
  const navigate = useNavigate();
  const { transactions, stats, riskDistribution } = useData();

  // Most recent critical/high transactions
  const recent = transactions
    .filter(t => ['high','critical'].includes(t.riskLevel))
    .sort((a,b) => new Date(b.date) - new Date(a.date))
    .slice(0, 6);

  // Risk-distribution bar chart data (ordered most→least severe)
  const distMap = Object.fromEntries(riskDistribution.map(d => [d.name, d.value]));
  const riskChartData = ['Critical', 'High', 'Medium', 'Low']
    .map(name => ({ name, value: distMap[name] || 0 }));

  return (
    <div className={styles.page}>
      <PageHeader
        title="Analyst Dashboard"
        subtitle="Transaction monitoring and fraud review"
        actions={
          <button className={styles.primaryBtn} onClick={() => navigate('/analyst/transactions')}>
            <FileText size={15} /> Review Transactions
          </button>
        }
      />

      {/* ── KPI row ── */}
      <div className={styles.statsGrid}>
        <StatCard label="Total Transactions" value={stats.total}     icon={Activity}       color="#0f6b63" trend={8}  />
        <StatCard label="Flagged"            value={stats.flagged}   icon={AlertTriangle}  color="#8c2033" trend={3}  />
        <StatCard label="Pending Review"     value={stats.pending}   icon={Clock}          color="#a06a12" trend={-5} />
        <StatCard label="Approved"           value={stats.approved}  icon={CheckCircle}    color="#157a45" trend={12} />
        <StatCard label="Rejected"           value={stats.rejected}  icon={XCircle}        color="#4a1d63" trend={2}  />
        <StatCard label="Avg Risk Score"     value={stats.avgRisk}   icon={TrendingUp}     color="#b7791f" subtitle="out of 100" />
      </div>

      {/* ── Lower row: chart (left) + recent table (right) ── */}
      <div className={styles.lowerRow}>
      {/* ── Risk distribution (horizontal bars) ── */}
      <Card title="Risk Distribution" subtitle="Transactions by risk level" className={styles.chartCard}>
        <div className={styles.chartFill}>
          <ResponsiveContainer>
            <BarChart
              data={riskChartData}
              layout="vertical"
              margin={{ top: 8, right: 40, left: 8, bottom: 8 }}
              barCategoryGap="28%"
            >
              <XAxis type="number" hide />
              <YAxis
                type="category"
                dataKey="name"
                width={74}
                tick={{ fontSize: 13, fill: '#9c9384' }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                formatter={(value) => [`${value} transactions`, 'Count']}
                cursor={{ fill: 'rgba(156,147,132,0.14)' }}
              />
              <Bar dataKey="value" radius={[0, 6, 6, 0]} maxBarSize={34}>
                {riskChartData.map((entry) => (
                  <Cell key={entry.name} fill={RISK_COLORS[entry.name] || '#9c9384'} />
                ))}
                <LabelList dataKey="value" position="right" style={{ fill: 'var(--text)', fontSize: 12.5, fontWeight: 600 }} />
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>

      {/* ── Recent flagged transactions ── */}
      <Card title="Recent High-Risk Transactions" subtitle="Latest flagged activity" actions={
        <button className={styles.linkBtn} onClick={() => navigate('/analyst/transactions')}>View all →</button>
      }>
        <div className={styles.recentTable}>
          <table className={styles.table}>
            <thead>
              <tr>
                {['ID','Customer','Merchant','Amount','Risk','Status','Date'].map(h => (
                  <th key={h} className={styles.th}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {recent.map(t => (
                <tr
                  key={t.id}
                  className={styles.row}
                  onClick={() => navigate(`/analyst/transactions/${t.id}`)}
                >
                  <td className={`${styles.td} ${styles.mono}`}>{t.id}</td>
                  <td className={styles.td}>{t.customerName}</td>
                  <td className={styles.td}>{t.merchant}</td>
                  <td className={`${styles.td} ${styles.bold}`}>{fmtAmt(t.amount, t.currency)}</td>
                  <td className={styles.td}><RiskBadge level={t.riskLevel} /></td>
                  <td className={styles.td}><StatusBadge status={t.status} /></td>
                  <td className={`${styles.td} ${styles.muted}`}>{fmt(t.date)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
      </div>
    </div>
  );
}
