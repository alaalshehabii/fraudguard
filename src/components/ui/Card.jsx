/**
 * Card · generic white container card.
 */
import styles from './Card.module.css';

export default function Card({ children, className = '', title, subtitle, actions, noPad }) {
  return (
    <div className={`${styles.card} ${className}`}>
      {(title || actions) && (
        <div className={styles.cardHeader}>
          <div>
            {title && <h3 className={styles.cardTitle}>{title}</h3>}
            {subtitle && <p className={styles.cardSubtitle}>{subtitle}</p>}
          </div>
          {actions && <div className={styles.cardActions}>{actions}</div>}
        </div>
      )}
      <div className={noPad ? styles.bodyNoPad : styles.body}>{children}</div>
    </div>
  );
}
