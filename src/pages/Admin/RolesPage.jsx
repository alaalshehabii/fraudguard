/**
 * Roles & Permissions page · visual permission matrix.
 */
import React from 'react';
import { Check, X } from 'lucide-react';
import PageHeader from '../../components/ui/PageHeader';
import Card       from '../../components/ui/Card';
import styles     from './RolesPage.module.css';

const PERMISSIONS = [
  { category: 'Transactions', items: [
    { name: 'View transactions',     analyst: true,  manager: true,  admin: true  },
    { name: 'Approve transactions',  analyst: true,  manager: true,  admin: true  },
    { name: 'Reject transactions',   analyst: true,  manager: true,  admin: true  },
    { name: 'Escalate to manager',   analyst: true,  manager: false, admin: true  },
    { name: 'Final approval override',analyst: false, manager: true, admin: true  },
    { name: 'View all transactions', analyst: false, manager: true,  admin: true  },
  ]},
  { category: 'Reports', items: [
    { name: 'View own reports',      analyst: true,  manager: true,  admin: true  },
    { name: 'View team reports',     analyst: false, manager: true,  admin: true  },
    { name: 'Export reports',        analyst: true,  manager: true,  admin: true  },
    { name: 'System-wide reports',   analyst: false, manager: false, admin: true  },
  ]},
  { category: 'Users', items: [
    { name: 'View users',            analyst: false, manager: true,  admin: true  },
    { name: 'Create users',          analyst: false, manager: false, admin: true  },
    { name: 'Edit users',            analyst: false, manager: false, admin: true  },
    { name: 'Disable users',         analyst: false, manager: false, admin: true  },
  ]},
  { category: 'System', items: [
    { name: 'View audit logs',       analyst: false, manager: false, admin: true  },
    { name: 'System settings',       analyst: false, manager: false, admin: true  },
    { name: 'Manage roles',          analyst: false, manager: false, admin: true  },
    { name: 'Alert thresholds',      analyst: false, manager: true,  admin: true  },
  ]},
];

function Tick({ yes }) {
  return yes
    ? <div className={styles.yes}><Check size={13} /></div>
    : <div className={styles.no}><X size={13} /></div>;
}

export default function RolesPage() {
  return (
    <div className={styles.page}>
      <PageHeader title="Roles & Permissions" subtitle="Permission matrix across all system roles" />
      <Card>
        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th className={styles.th} style={{ width:'55%' }}>Permission</th>
                <th className={`${styles.th} ${styles.center}`}>Analyst</th>
                <th className={`${styles.th} ${styles.center}`}>Manager</th>
                <th className={`${styles.th} ${styles.center}`}>Admin</th>
              </tr>
            </thead>
            <tbody>
              {PERMISSIONS.map(group => (
                <React.Fragment key={group.category}>
                  <tr>
                    <td colSpan={4} className={styles.groupHeader}>{group.category}</td>
                  </tr>
                  {group.items.map(p => (
                    <tr key={p.name} className={styles.row}>
                      <td className={styles.td}>{p.name}</td>
                      <td className={`${styles.td} ${styles.center}`}><Tick yes={p.analyst} /></td>
                      <td className={`${styles.td} ${styles.center}`}><Tick yes={p.manager} /></td>
                      <td className={`${styles.td} ${styles.center}`}><Tick yes={p.admin} /></td>
                    </tr>
                  ))}
                </React.Fragment>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
