/**
 * Reports page · charts, summary cards, and export button.
 */
import {
  BarChart, Bar, LineChart, Line, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
} from 'recharts';
import { Download, TrendingUp, AlertTriangle, CheckCircle, XCircle } from 'lucide-react';
import PageHeader from '../../components/ui/PageHeader';
import Card       from '../../components/ui/Card';
import StatCard   from '../../components/ui/StatCard';
import { useData } from '../../context/DataContext';
import { useAuth } from '../../context/AuthContext';
import styles from './ReportsPage.module.css';

const PIE_COLORS = ['#10b981','#f59e0b','#ef4444','#7c3aed'];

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

export default function ReportsPage() {
  const {
    transactions,
    stats,
    riskDistribution: riskDist,
    monthlyTrend: trend,
    categoryBreakdown: catBreak,
    logAction,
  } = useData();
  const { currentUser } = useAuth();

  function handleExport() {
    const header = ['Transaction ID','Customer','Merchant','Amount','Currency','Country','Risk Level','Risk Score','Status','Date'];
    const rows = [header, ...transactions.map(t => [
      t.id, t.customerName, t.merchant, t.amount, t.currency, t.country,
      t.riskLevel, t.riskScore, t.status, new Date(t.date).toISOString().slice(0, 10),
    ])];
    exportCsv(rows, `fraudguard-transactions-${new Date().toISOString().slice(0, 10)}.csv`);
    logAction(currentUser?.name, 'Exported transactions report', 'export');
  }

  return (
    <div className={styles.page}>
      <PageHeader
        title="Reports & Analytics"
        subtitle="Transaction analytics and fraud detection metrics"
        actions={
          <button className={styles.exportBtn} onClick={handleExport}>
            <Download size={15} /> Export CSV
          </button>
        }
      />

      <div className={styles.statsRow}>
        <StatCard label="Total Transactions" value={stats.total}     icon={TrendingUp}    color="#3b82f6" />
        <StatCard label="Flagged"            value={stats.flagged}   icon={AlertTriangle} color="#ef4444" />
        <StatCard label="Approved"           value={stats.approved}  icon={CheckCircle}   color="#10b981" />
        <StatCard label="Rejected"           value={stats.rejected}  icon={XCircle}       color="#7c3aed" />
      </div>

      <div className={styles.chartsRow}>
        <Card title="Monthly Transaction Volume" className={styles.wide}>
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={trend} margin={{ top:5, right:10, left:-20, bottom:0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis dataKey="month" tick={{ fontSize: 11, fill: 'var(--text-muted)' }} />
              <YAxis tick={{ fontSize: 11, fill: 'var(--text-muted)' }} />
              <Tooltip contentStyle={{ fontSize: 12, borderRadius: 10, background: 'var(--surface)', border: '1px solid var(--border)', color: 'var(--text)', boxShadow: 'var(--shadow-md)' }} />
              <Legend wrapperStyle={{ fontSize:12 }} />
              <Bar dataKey="total"    name="Total"    fill="#3b82f6" radius={[4,4,0,0]} />
              <Bar dataKey="flagged"  name="Flagged"  fill="#ef4444" radius={[4,4,0,0]} />
              <Bar dataKey="approved" name="Approved" fill="#10b981" radius={[4,4,0,0]} />
            </BarChart>
          </ResponsiveContainer>
        </Card>

        <Card title="Risk Level Distribution">
          <ResponsiveContainer width="100%" height={240}>
            <PieChart>
              <Pie data={riskDist} cx="50%" cy="50%" outerRadius={90} dataKey="value" label={({ name, percent }) => `${name} ${(percent*100).toFixed(0)}%`}>
                {riskDist.map((_, i) => <Cell key={i} fill={PIE_COLORS[i]} />)}
              </Pie>
              <Tooltip contentStyle={{ fontSize: 12, borderRadius: 10, background: 'var(--surface)', border: '1px solid var(--border)', color: 'var(--text)', boxShadow: 'var(--shadow-md)' }} />
            </PieChart>
          </ResponsiveContainer>
        </Card>
      </div>

      <div className={styles.chartsRow}>
        <Card title="Category Breakdown">
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={catBreak} layout="vertical" margin={{ top:5, right:20, left:80, bottom:0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis type="number" tick={{ fontSize: 11, fill: 'var(--text-muted)' }} />
              <YAxis dataKey="name" type="category" tick={{ fontSize: 11, fill: 'var(--text-muted)' }} width={80} />
              <Tooltip contentStyle={{ fontSize: 12, borderRadius: 10, background: 'var(--surface)', border: '1px solid var(--border)', color: 'var(--text)', boxShadow: 'var(--shadow-md)' }} />
              <Bar dataKey="count" name="Transactions" fill="#3b82f6" radius={[0,4,4,0]} />
            </BarChart>
          </ResponsiveContainer>
        </Card>

        <Card title="Approval Trend">
          <ResponsiveContainer width="100%" height={240}>
            <LineChart data={trend} margin={{ top:5, right:10, left:-20, bottom:0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis dataKey="month" tick={{ fontSize: 11, fill: 'var(--text-muted)' }} />
              <YAxis tick={{ fontSize: 11, fill: 'var(--text-muted)' }} />
              <Tooltip contentStyle={{ fontSize: 12, borderRadius: 10, background: 'var(--surface)', border: '1px solid var(--border)', color: 'var(--text)', boxShadow: 'var(--shadow-md)' }} />
              <Legend wrapperStyle={{ fontSize:12 }} />
              <Line type="monotone" dataKey="approved" name="Approved" stroke="#10b981" strokeWidth={2} dot={false} />
              <Line type="monotone" dataKey="rejected" name="Rejected" stroke="#ef4444" strokeWidth={2} dot={false} />
              <Line type="monotone" dataKey="flagged"  name="Flagged"  stroke="#f59e0b" strokeWidth={2} dot={false} strokeDasharray="5 5" />
            </LineChart>
          </ResponsiveContainer>
        </Card>
      </div>
    </div>
  );
}
