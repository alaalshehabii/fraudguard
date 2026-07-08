/**
 * Topbar · page header with breadcrumb, search, notification bell,
 * and user profile menu.
 */
import { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Menu, Bell, ChevronDown, LogOut, Settings, Sun, Moon } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useData } from '../../context/DataContext';
import { useTheme } from '../../context/ThemeContext';
import styles from './Topbar.module.css';

// Build breadcrumb from pathname
function buildCrumbs(pathname) {
  const parts = pathname.split('/').filter(Boolean);
  return parts.map((p, i) => ({
    label: p.charAt(0).toUpperCase() + p.slice(1).replace(/-/g, ' '),
    path: '/' + parts.slice(0, i + 1).join('/'),
  }));
}

export default function Topbar({ onMenuClick }) {
  const { currentUser, logout } = useAuth();
  const { alerts, unreadCount, markNotificationsRead } = useData();
  const { isDark, toggleTheme } = useTheme();
  const navigate  = useNavigate();
  const location  = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  const crumbs = buildCrumbs(location.pathname);
  const topAlerts = alerts.slice(0, 6);

  function handleLogout() {
    setMenuOpen(false);
    logout();
    navigate('/login', { replace: true });
  }

  function toggleNotif() {
    setNotifOpen(v => {
      const next = !v;
      if (next) markNotificationsRead();
      return next;
    });
  }

  function openAlert(txId) {
    setNotifOpen(false);
    // Transaction detail lives under the /analyst route group (admins may view it too),
    // so always route there — /admin/transactions/:id does not exist.
    navigate(`/analyst/transactions/${txId}`);
  }

  const settingsPath = currentUser
    ? `/${currentUser.role}/settings`
    : '/login';

  return (
    <header className={styles.topbar}>
      {/* Left: hamburger + breadcrumbs */}
      <div className={styles.left}>
        <button
          className={styles.menuBtn}
          onClick={onMenuClick}
          aria-label="Toggle sidebar"
        >
          <Menu size={20} />
        </button>

        <nav aria-label="Breadcrumb" className={styles.breadcrumbs}>
          {crumbs.map((c, i) => (
            <span key={c.path} className={styles.crumbItem}>
              {i > 0 && <span className={styles.crumbSep}>/</span>}
              <span className={i === crumbs.length - 1 ? styles.crumbActive : styles.crumb}>
                {c.label}
              </span>
            </span>
          ))}
        </nav>
      </div>

      {/* Right: theme + bell + user */}
      <div className={styles.right}>
        <button
          className={styles.iconBtn}
          aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
          title={isDark ? 'Light mode' : 'Dark mode'}
          onClick={toggleTheme}
        >
          {isDark ? <Sun size={18} /> : <Moon size={18} />}
        </button>

        {/* Fraud alerts are an analyst concern; admins (system administration) don't see them. */}
        {currentUser?.role === 'analyst' && (
        <div className={styles.profileWrapper}>
          <button className={styles.iconBtn} aria-label="Notifications" onClick={toggleNotif}>
            <Bell size={18} />
            {unreadCount > 0 && <span className={styles.notifDot} aria-hidden="true" />}
          </button>

          {notifOpen && (
            <>
              <div className={styles.menuBackdrop} onClick={() => setNotifOpen(false)} />
              <div className={styles.dropdown}>
                <div className={styles.dropdownHeader}>
                  <div>
                    <p className={styles.dropdownName}>Fraud Alerts</p>
                    <p className={styles.dropdownEmail}>{alerts.length} active alert{alerts.length !== 1 ? 's' : ''}</p>
                  </div>
                </div>
                <div className={styles.dropdownDivider} />
                {topAlerts.length === 0 ? (
                  <div className={styles.dropdownItem}>No active alerts</div>
                ) : topAlerts.map(a => (
                  <button key={a.id} className={styles.dropdownItem} onClick={() => openAlert(a.id)}>
                    <Bell size={15} />
                    <span style={{ textAlign: 'left', lineHeight: 1.3 }}>
                      <strong>{a.id}</strong> · {a.customerName}
                      <br />
                      <span style={{ fontSize: 12, opacity: 0.7 }}>
                        {a.riskLevel} risk · score {a.riskScore}
                      </span>
                    </span>
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
        )}

        <div className={styles.profileWrapper}>
          <button
            className={styles.profileBtn}
            onClick={() => setMenuOpen(v => !v)}
            aria-haspopup="true"
            aria-expanded={menuOpen}
          >
            <div className={styles.avatar}>{currentUser?.avatar}</div>
            <span className={styles.userName}>{currentUser?.name?.split(' ')[0]}</span>
            <ChevronDown size={14} className={menuOpen ? styles.chevronOpen : ''} />
          </button>

          {menuOpen && (
            <>
              <div className={styles.menuBackdrop} onClick={() => setMenuOpen(false)} />
              <div className={styles.dropdown}>
                <div className={styles.dropdownHeader}>
                  <div className={styles.dropdownAvatar}>{currentUser?.avatar}</div>
                  <div>
                    <p className={styles.dropdownName}>{currentUser?.name}</p>
                    <p className={styles.dropdownEmail}>{currentUser?.email}</p>
                  </div>
                </div>

                <div className={styles.dropdownDivider} />

                <button
                  className={styles.dropdownItem}
                  onClick={() => { setMenuOpen(false); navigate(settingsPath); }}
                >
                  <Settings size={15} /> Settings
                </button>

                <div className={styles.dropdownDivider} />

                <button className={`${styles.dropdownItem} ${styles.dropdownItemDanger}`} onClick={handleLogout}>
                  <LogOut size={15} /> Sign Out
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
