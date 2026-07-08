/**
 * User Management (view-only) for Manager role.
 */
import { useData } from '../../context/DataContext';
import PageHeader from '../../components/ui/PageHeader';
import Card       from '../../components/ui/Card';
import styles     from './UsersViewPage.module.css';

const ROLE_COLOR = { analyst:'#3b82f6', manager:'#10b981', admin:'#f59e0b' };

export default function UsersViewPage() {
  const { users } = useData();
  return (
    <div className={styles.page}>
      <PageHeader title="Team Members" subtitle="View your team's accounts (read-only)" />
      <Card>
        <table className={styles.table}>
          <thead>
            <tr>
              {['User','Email','Role','Department','Status'].map(h=>(
                <th key={h} className={styles.th}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {users.map(u => (
              <tr key={u.id} className={styles.row}>
                <td className={styles.td}>
                  <div className={styles.userCell}>
                    <div className={styles.avatar} style={{ background: ROLE_COLOR[u.role]+'33', color: ROLE_COLOR[u.role] }}>
                      {u.avatar}
                    </div>
                    <div>
                      <p className={styles.userName}>{u.name}</p>
                      <p className={styles.userSub}>@{u.username}</p>
                    </div>
                  </div>
                </td>
                <td className={styles.td}>{u.email}</td>
                <td className={styles.td}>
                  <span className={styles.roleBadge} style={{ background: ROLE_COLOR[u.role]+'22', color: ROLE_COLOR[u.role] }}>
                    {u.role.charAt(0).toUpperCase() + u.role.slice(1)}
                  </span>
                </td>
                <td className={styles.td}>{u.department}</td>
                <td className={styles.td}>
                  <span className={styles.statusBadge}>{u.active ? 'Active' : 'Disabled'}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  );
}
