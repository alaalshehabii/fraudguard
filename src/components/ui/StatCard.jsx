/**
 * StatCard · KPI summary card used across all dashboards.
 */
import styles from './StatCard.module.css';

export default function StatCard({ label, value, icon: Icon, color = '#0f6b63', trend, subtitle }) {
  return (
    <div className={styles.card}>
      <div className={styles.header}>
        <div className={styles.iconBox} style={{ background: color + '18', color }}>
          <Icon size={20} />
        </div>
        {trend !== undefined && (
          <span className={`${styles.trend} ${trend >= 0 ? styles.trendUp : styles.trendDown}`}>
            {trend >= 0 ? '▲' : '▼'} {Math.abs(trend)}%
          </span>
        )}
      </div>
      <p className={styles.value}>{typeof value === 'number' ? value.toLocaleString() : value}</p>
      <p className={styles.label}>{label}</p>
      {subtitle && <p className={styles.subtitle}>{subtitle}</p>}
    </div>
  );
}
