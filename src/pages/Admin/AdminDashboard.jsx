/**
 * Admin Dashboard · system statistics, user management, audit overview.
 */
import {
  Users, Shield, Activity, AlertTriangle,
  CheckCircle, Clock, TrendingUp, Server,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import StatCard   from '../../components/ui/StatCard';
import Card       from '../../components/ui/Card';
import PageHeader from '../../components/ui/PageHeader';
import { useData } from '../../context/DataContext';
import styles from './AdminDashboard.module.css';

const LOG_COLORS = {
  approve: '#10b981', reject: '#ef4444', admin: '#f59e0b',
  override: '#7c3aed', escalate: '#3b82f6', note: '#6b7280', export: '#0ea5e9',
};

export default function AdminDashboard() {
  const navigate = useNavigate();
  const { users, stats, auditLogs } = useData();
  const recentLogs = auditLogs.slice(0, 10);

  return (
    <div className={styles.page}>
      <PageHeader
        title="Admin Dashboard"
        subtitle="System-wide statistics, user management, and audit logs"
      />

      {/* KPIs */}
      <div className={styles.statsGrid}>
        <StatCard label="Total Transactions" value={stats.total}     icon={Activity}      color="#3b82f6" />
        <StatCard label="Active Users"       value={users.filter(u => u.active).length} icon={Users} color="#10b981" />
        <StatCard label="Flagged"            value={stats.flagged}   icon={AlertTriangle} color="#ef4444" />
        <StatCard label="Avg Risk Score"     value={stats.avgRisk}   icon={TrendingUp}    color="#0ea5e9" subtitle="out of 100" />
        <StatCard label="Pending"            value={stats.pending}   icon={Clock}         color="#f59e0b" />
        <StatCard label="Approved"           value={stats.approved}  icon={CheckCircle}   color="#10b981" />
        <StatCard label="Rejected"           value={stats.rejected}  icon={Shield}        color="#7c3aed" />
        <StatCard label="Uptime"             value="99.98%"          icon={Server}        color="#06b6d4" subtitle="Last 30 days" />
      </div>

      {/* Audit log */}
      <Card
        title="Recent Audit Log"
        subtitle="Latest system activity"
        actions={<button className={styles.mgrBtn} onClick={() => navigate('/admin/settings')}>View all →</button>}
      >
        <div className={styles.auditList}>
          {recentLogs.map(log => (
            <div key={log.id} className={styles.auditItem}>
              <div
                className={styles.auditDot}
                style={{ background: (LOG_COLORS[log.type] || '#6b7280') + '33', color: LOG_COLORS[log.type] || '#6b7280' }}
              >
                <Activity size={12} />
              </div>
              <div className={styles.auditBody}>
                <p className={styles.auditUser}>{log.user}</p>
                <p className={styles.auditAction}>{log.action}</p>
              </div>
              <span className={styles.auditTime}>{log.time}</span>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
