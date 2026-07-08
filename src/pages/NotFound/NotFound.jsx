/**
 * 404 · Not Found page
 */
import { useNavigate } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import styles from './NotFound.module.css';

export default function NotFound() {
  const navigate = useNavigate();
  return (
    <div className={styles.page}>
      <ShieldAlert size={56} color="#0f6b63" />
      <h1 className={styles.code}>404</h1>
      <p className={styles.msg}>Page not found</p>
      <button className={styles.btn} onClick={() => navigate(-1)}>
        Go back
      </button>
    </div>
  );
}
