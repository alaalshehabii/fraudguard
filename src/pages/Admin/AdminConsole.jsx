/**
 * Admin Console — the admin's single page: system health at a glance, plus
 * user management and the audit log as tabs. Everything an admin needs, one place.
 */
import { useState } from 'react';
import { Activity, Users, AlertTriangle, TrendingUp } from 'lucide-react';
import PageHeader from '../../components/ui/PageHeader';
import StatCard   from '../../components/ui/StatCard';
import { useData } from '../../context/DataContext';
import UserManagementPage from './UserManagementPage';
import AuditLogsPage      from './AuditLogsPage';
import RulesEnginePage    from './RulesEnginePage';
import WatchlistPage      from '../shared/WatchlistPage';
import styles from '../shared/Hub.module.css';

const TABS = [
  { id: 'users',     label: 'Users' },
  { id: 'rules',     label: 'Detection Rules' },
  { id: 'watchlist', label: 'Watchlist' },
  { id: 'audit',     label: 'Audit Log' },
];

export default function AdminConsole() {
  const { stats, users, auditLogs } = useData();
  const [tab, setTab] = useState('users');

  return (
    <div className={styles.hub}>
      <PageHeader title="Admin Console" subtitle="System health, users, detection, and audit trail" />

      {/* System health at a glance */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 14, marginBottom: 4 }}>
        <StatCard label="Total Transactions" value={stats.total} icon={Activity} color="#0f6b63" />
        <StatCard label="Active Users"       value={users.filter(u => u.active).length} icon={Users} color="#157a45" />
        <StatCard label="Flagged"            value={stats.flagged} icon={AlertTriangle} color="#8c2033" />
        <StatCard label="Audit Events"       value={auditLogs.length} icon={TrendingUp} color="#b7791f" />
      </div>

      <div className={styles.tabs}>
        {TABS.map(t => (
          <button key={t.id} className={`${styles.tab} ${tab === t.id ? styles.tabActive : ''}`} onClick={() => setTab(t.id)}>
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'users'     && <UserManagementPage />}
      {tab === 'rules'     && <RulesEnginePage />}
      {tab === 'watchlist' && <WatchlistPage />}
      {tab === 'audit'     && <AuditLogsPage />}
    </div>
  );
}
