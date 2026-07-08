/**
 * Sidebar · role-aware navigation.
 * Shows different menu items depending on the logged-in role.
 */
import { NavLink, useNavigate } from 'react-router-dom';
import {
  ShieldCheck, LayoutDashboard, FileSearch,
  LogOut, ChevronRight, X, Contact,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import styles from './Sidebar.module.css';

// ── Menu definitions per role (bilingual EN / AR) — kept deliberately lean ──
const MENUS = {
  analyst: [
    { label: 'Dashboard',    ar: 'لوحة التحكم', icon: LayoutDashboard,   to: '/analyst/dashboard' },
    { label: 'Transactions', ar: 'المعاملات',   icon: FileSearch,        to: '/analyst/transactions' },
    { label: 'Customers',    ar: 'العملاء',     icon: Contact,           to: '/analyst/customers' },
  ],
  admin: [
    { label: 'Admin Console', ar: 'وحدة الإدارة', icon: LayoutDashboard, to: '/admin' },
  ],
};

const ROLE_LABELS = { analyst: 'Analyst', admin: 'Admin' };
const ROLE_COLORS = { analyst: 'var(--accent)', admin: 'var(--warning)' };

export default function Sidebar({ open, onClose }) {
  const { currentUser, logout } = useAuth();
  const navigate = useNavigate();
  const menu = MENUS[currentUser?.role] || [];

  function handleLogout() {
    logout();
    navigate('/login', { replace: true });
  }

  return (
    <aside className={`${styles.sidebar} ${open ? styles.open : ''}`}>
      {/* Brand header */}
      <div className={styles.brand}>
        <div className={styles.brandIcon}><ShieldCheck size={20} color="#fff" /></div>
        <div className={styles.brandText}>
          <span className={styles.brandName}>FraudGuard</span>
          <span className={styles.brandTag}>Bahrain · البحرين</span>
        </div>
        <button className={styles.closeBtn} onClick={onClose} aria-label="Close menu">
          <X size={18} />
        </button>
      </div>

      {/* Role badge */}
      <div className={styles.roleBadge}>
        <span
          className={styles.roleTag}
          style={{ background: ROLE_COLORS[currentUser?.role] + '22', color: ROLE_COLORS[currentUser?.role] }}
        >
          {ROLE_LABELS[currentUser?.role]}
        </span>
        <span className={styles.roleName}>{currentUser?.name}</span>
      </div>

      {/* Nav items */}
      <nav className={styles.nav} aria-label="Main navigation">
        <ul className={styles.navList}>
          {menu.map(({ label, ar, icon: Icon, to }) => (
            <li key={to}>
              <NavLink
                to={to}
                onClick={onClose}
                className={({ isActive }) =>
                  `${styles.navItem} ${isActive ? styles.navItemActive : ''}`
                }
              >
                <Icon size={18} className={styles.navIcon} />
                <span className={styles.navLabel}>{label}</span>
                <span className={styles.navLabelAr}>{ar}</span>
                <ChevronRight size={14} className={styles.navChevron} />
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>

      {/* Logout */}
      <div className={styles.footer}>
        <button className={styles.logoutBtn} onClick={handleLogout}>
          <LogOut size={16} />
          <span>Sign Out</span>
        </button>
      </div>
    </aside>
  );
}
