/**
 * RiskBadge · coloured pill showing risk level.
 */
import styles from './RiskBadge.module.css';

const CONFIG = {
  low:      { label: 'Low',      cls: 'low'      },
  medium:   { label: 'Medium',   cls: 'medium'   },
  high:     { label: 'High',     cls: 'high'      },
  critical: { label: 'Critical', cls: 'critical'  },
};

export default function RiskBadge({ level }) {
  const cfg = CONFIG[level] || CONFIG.low;
  return <span className={`${styles.badge} ${styles[cfg.cls]}`}>{cfg.label}</span>;
}
