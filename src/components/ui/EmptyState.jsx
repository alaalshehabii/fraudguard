import styles from './EmptyState.module.css';
import { SearchX } from 'lucide-react';

export default function EmptyState({ icon: Icon = SearchX, title = 'No results', message }) {
  return (
    <div className={styles.wrap}>
      <Icon size={40} className={styles.icon} />
      <p className={styles.title}>{title}</p>
      {message && <p className={styles.message}>{message}</p>}
    </div>
  );
}
