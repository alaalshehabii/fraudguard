/**
 * Transactions hub — one page with two tabs (My Queue + All Transactions),
 * so the sidebar stays lean.
 */
import { useState } from 'react';
import TransactionReview from '../Analyst/TransactionReview';
import MyQueuePage       from './MyQueuePage';
import styles from './Hub.module.css';

export default function TransactionsHub() {
  const [tab, setTab] = useState('queue');

  const tabs = [
    { id: 'queue', label: 'My Queue' },
    { id: 'all',   label: 'All Transactions' },
  ];

  return (
    <div className={styles.hub}>
      <div className={styles.tabs}>
        {tabs.map(t => (
          <button
            key={t.id}
            className={`${styles.tab} ${tab === t.id ? styles.tabActive : ''}`}
            onClick={() => setTab(t.id)}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'queue' && <MyQueuePage />}
      {tab === 'all'   && <TransactionReview />}
    </div>
  );
}
