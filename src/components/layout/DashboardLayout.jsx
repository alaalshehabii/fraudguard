/**
 * DashboardLayout · the persistent shell wrapping every authenticated page.
 * Contains Sidebar + Topbar + main content area.
 */
import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar';
import Topbar  from './Topbar';
import styles  from './DashboardLayout.module.css';

export default function DashboardLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className={styles.shell}>
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className={styles.overlay}
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      <div className={styles.body}>
        <Topbar onMenuClick={() => setSidebarOpen(v => !v)} />
        <main className={styles.main}>
          <Outlet />
        </main>
      </div>
    </div>
  );
}
