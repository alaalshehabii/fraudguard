/**
 * Detection hub — Rules + Watchlist under one page (both configure detection).
 */
import { useState } from 'react';
import RulesEnginePage from '../Admin/RulesEnginePage';
import WatchlistPage   from './WatchlistPage';
import styles from './Hub.module.css';

export default function DetectionHub() {
  const [tab, setTab] = useState('rules');
  return (
    <div className={styles.hub}>
      <div className={styles.tabs}>
        <button className={`${styles.tab} ${tab === 'rules' ? styles.tabActive : ''}`} onClick={() => setTab('rules')}>Detection Rules</button>
        <button className={`${styles.tab} ${tab === 'watchlist' ? styles.tabActive : ''}`} onClick={() => setTab('watchlist')}>Watchlist</button>
      </div>
      {tab === 'rules'     && <RulesEnginePage />}
      {tab === 'watchlist' && <WatchlistPage />}
    </div>
  );
}
