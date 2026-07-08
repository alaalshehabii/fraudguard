/**
 * Unauthorized · shown when a user accesses a route their role can't see.
 */
import { useNavigate } from 'react-router-dom';
import { ShieldOff } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import styles from './Unauthorized.module.css';

const ROLE_HOME = {
  analyst: '/analyst/dashboard',
  admin:   '/admin',
};

export default function Unauthorized() {
  const navigate = useNavigate();
  const { currentUser } = useAuth();

  function goHome() {
    const dest = (currentUser && ROLE_HOME[currentUser.role]) || '/login';
    navigate(dest, { replace: true });
  }

  return (
    <div className={styles.page}>
      <ShieldOff size={56} color="#8c2033" />
      <h1 className={styles.code}>403</h1>
      <p className={styles.msg}>You don't have permission to view this page.</p>
      <button className={styles.btn} onClick={goHome}>
        Back to my dashboard
      </button>
    </div>
  );
}
