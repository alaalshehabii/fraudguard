/**
 * StatusBadge · coloured pill for transaction status.
 */
import styles from './StatusBadge.module.css';

const CONFIG = {
  pending:   { label: 'Pending',   cls: 'pending'   },
  approved:  { label: 'Approved',  cls: 'approved'  },
  rejected:  { label: 'Rejected',  cls: 'rejected'  },
  escalated: { label: 'Escalated', cls: 'escalated' },
};

export default function StatusBadge({ status }) {
  const cfg = CONFIG[status] || CONFIG.pending;
  return <span className={`${styles.badge} ${styles[cfg.cls]}`}>{cfg.label}</span>;
}
