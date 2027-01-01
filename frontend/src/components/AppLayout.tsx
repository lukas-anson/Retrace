import { NavLink, Outlet } from 'react-router';
import { VisualizationsProvider } from '../api/VisualizationsProvider';
import styles from './AppLayout.module.css';
import { ReadyNotice } from './ReadyNotice';

// Lucide "history" icon (ISC licence), drawn dark on the accent square.
function Logo() {
  return (
    <svg aria-hidden="true" width="22" height="22" viewBox="0 0 22 22" className={styles.logo}>
      <rect width="22" height="22" rx="6" fill="var(--accent)" />
      <svg
        x="4"
        y="4"
        width="14"
        height="14"
        viewBox="0 0 24 24"
        fill="none"
        stroke="var(--bg)"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
        <path d="M3 3v5h5" />
        <path d="M12 7v5l4 2" />
      </svg>
    </svg>
  );
}

export function AppLayout() {
  return (
    <div className={styles.shell}>
      <header className={styles.header}>
        <div className={styles.brand}>
          <Logo />
          Retrace
        </div>
        <nav aria-label="Main" className={styles.nav}>
          <NavLink to="/" end className={styles.navLink}>
            New attempt
          </NavLink>
          <NavLink to="/attempts" end className={styles.navLink}>
            Past attempts
          </NavLink>
        </nav>
      </header>
      <VisualizationsProvider>
        <Outlet />
        <ReadyNotice />
      </VisualizationsProvider>
    </div>
  );
}
