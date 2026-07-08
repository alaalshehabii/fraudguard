/**
 * Escalations page · manager final review queue.
 */
import { useNavigate } from 'react-router-dom';
import PageHeader        from '../../components/ui/PageHeader';
import TransactionTable  from '../../components/transactions/TransactionTable';
import styles            from './EscalationsPage.module.css';

export default function EscalationsPage() {
  return (
    <div className={styles.page}>
      <PageHeader
        title="Escalations Queue"
        subtitle="Transactions escalated by analysts for manager review and final approval"
      />
      <TransactionTable filterByStatus="escalated" detailBase="/manager/transactions" />
    </div>
  );
}
