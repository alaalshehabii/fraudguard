/**
 * Transaction Review page · full searchable, filterable transaction list.
 */
import { useState } from 'react';
import { Upload } from 'lucide-react';
import PageHeader        from '../../components/ui/PageHeader';
import TransactionTable  from '../../components/transactions/TransactionTable';
import ImportTransactionsModal from '../../components/transactions/ImportTransactionsModal';
import { useAuth }       from '../../context/AuthContext';
import styles            from './TransactionReview.module.css';

export default function TransactionReview() {
  const { currentUser } = useAuth();
  const base = `/${currentUser?.role || 'analyst'}/transactions`;
  const [importOpen, setImportOpen] = useState(false);

  return (
    <div className={styles.page}>
      <PageHeader
        title="Transaction Review"
        subtitle="The complete, searchable list of every transaction · filter by risk, status, country, and more"
        actions={
          <button className={styles.importBtn} onClick={() => setImportOpen(true)}>
            <Upload size={15} /> Import CSV
          </button>
        }
      />
      <TransactionTable detailBase={base} />
      {importOpen && <ImportTransactionsModal onClose={() => setImportOpen(false)} />}
    </div>
  );
}
