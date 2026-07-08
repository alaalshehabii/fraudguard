/**
 * Customer 360 · one screen with everything about a customer:
 * profile, standing tier, risk summary, repeat-offender signal,
 * linked accounts (fraud rings), and full transaction history.
 */
import { useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft, Building2, Globe, MapPin, CreditCard, Mail, Phone,
  AlertTriangle, Activity, ShieldAlert, Clock, Users, Link2, FileDown,
} from 'lucide-react';
import PageHeader from '../../components/ui/PageHeader';
import StatCard   from '../../components/ui/StatCard';
import Card       from '../../components/ui/Card';
import RiskBadge  from '../../components/ui/RiskBadge';
import StatusBadge from '../../components/ui/StatusBadge';
import EmptyState from '../../components/ui/EmptyState';
import Pagination from '../../components/ui/Pagination';
import { usePaged } from '../../hooks/usePaged';
import { useData } from '../../context/DataContext';
import { useAuth } from '../../context/AuthContext';
import { CUSTOMERS } from '../../data/customers';
import { getCustomerSummary, getLinkedCustomers, TIERS } from '../../data/customerInsights';
import { printCustomerReport } from '../../utils/printReport';
import styles from './Customer360Page.module.css';

const TIER_ORDER = ['trusted', 'normal', 'watch', 'restricted'];

function fmtAmt(n, c) {
  return new Intl.NumberFormat('en-BH', { style: 'currency', currency: c || 'BHD', maximumFractionDigits: 0 }).format(n);
}
function fmtDate(d) {
  return d ? new Date(d).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '-';
}

export default function Customer360Page() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { transactions, customerStanding, setCustomerStanding } = useData();
  const { currentUser } = useAuth();
  const actor = currentUser?.name || 'Unknown';
  const roleBase = `/${currentUser?.role || 'analyst'}`;

  const customer = CUSTOMERS.find(c => c.id === id);
  const summary = useMemo(() => getCustomerSummary(id, transactions), [id, transactions]);
  const linked  = useMemo(() => getLinkedCustomers(id, transactions), [id, transactions]);
  const tier = customerStanding[id] || 'normal';

  const history = useMemo(
    () => [...summary.list].sort((a, b) => new Date(b.date) - new Date(a.date)),
    [summary],
  );
  const { pageData: historyPage, paginationProps: historyPag } = usePaged(history, 10);

  if (!customer) {
    return (
      <div className={styles.page}>
        <button className={styles.back} onClick={() => navigate(-1)}><ArrowLeft size={16} /> Back</button>
        <EmptyState title="Customer not found" message={`No customer with id ${id}.`} />
      </div>
    );
  }

  return (
    <div className={styles.page}>
      <button className={styles.back} onClick={() => navigate(-1)}><ArrowLeft size={16} /> Back</button>

      <PageHeader
        title={customer.name}
        subtitle={`${customer.id} · ${customer.city}, ${customer.country}`}
        actions={
          <button className={styles.dossierBtn} onClick={() => printCustomerReport(customer, summary, history)}>
            <FileDown size={15} /> Generate Dossier
          </button>
        }
      />

      {/* Profile + standing */}
      <div className={styles.topGrid}>
        <Card title="Profile" subtitle="Account holder details">
          <div className={styles.infoGrid}>
            <Info icon={Building2} label="Bank" value={customer.bank} />
            <Info icon={CreditCard} label="IBAN" value={customer.iban} mono />
            <Info icon={Globe} label="Country" value={customer.country} />
            <Info icon={MapPin} label="City" value={customer.city} />
            <Info icon={Mail} label="Email" value={customer.email} />
            <Info icon={Phone} label="Phone" value={customer.phone} />
            <Info icon={Clock} label="Last activity" value={fmtDate(summary.lastActivity)} />
          </div>
        </Card>

        <Card title="Customer Standing" subtitle="Feeds the risk engine">
          <p className={styles.tierDesc}>{TIERS[tier].desc}</p>
          <div className={styles.tierBtns}>
            {TIER_ORDER.map(t => (
              <button
                key={t}
                className={`${styles.tierBtn} ${tier === t ? styles.tierBtnActive : ''}`}
                onClick={() => setCustomerStanding(id, t, actor)}
              >
                {TIERS[t].label}
              </button>
            ))}
          </div>
          {summary.repeatOffender > 0 && (
            <div className={styles.repeatBanner}>
              <ShieldAlert size={16} />
              <span><strong>Repeat offender:</strong> {summary.confirmedFraud} confirmed fraud · {summary.rejected} rejected historically</span>
            </div>
          )}
        </Card>
      </div>

      {/* Risk summary */}
      <div className={styles.stats}>
        <StatCard label="Transactions"    value={summary.count}    icon={Activity}      color="#0f6b63" />
        <StatCard label="Flagged"         value={summary.flagged}  icon={AlertTriangle} color="#8c2033" />
        <StatCard label="Avg Risk"        value={summary.avg}      icon={Activity}      color="#a06a12" subtitle={`peak ${summary.max}`} />
        <StatCard label="Confirmed Fraud" value={summary.confirmedFraud} icon={ShieldAlert} color="#4a1d63" />
        <StatCard label="Open Cases"      value={summary.openCases} icon={Clock}        color="#14867b" />
        <StatCard label="Total Value"     value={fmtAmt(summary.totalValue, 'BHD')} icon={CreditCard} color="#157a45" />
      </div>

      {/* Linked accounts / fraud ring */}
      <Card
        title="Linked Accounts"
        subtitle="Other customers sharing this customer's device or IP · possible fraud ring"
      >
        {linked.length === 0 ? (
          <div className={styles.noLinks}><Link2 size={16} /> No shared devices or IPs with other customers.</div>
        ) : (
          <div className={styles.linkList}>
            {linked.map(l => (
              <button key={l.customerId} className={styles.linkItem} onClick={() => navigate(`${roleBase}/customers/${l.customerId}`)}>
                <div className={styles.linkAvatar}><Users size={15} /></div>
                <div className={styles.linkMain}>
                  <span className={styles.linkName}>{l.name}</span>
                  <span className={styles.linkId}>{l.customerId}</span>
                </div>
                <div className={styles.linkVia}>
                  {l.via.map(v => <span key={v} className={styles.viaChip}>{v}</span>)}
                </div>
              </button>
            ))}
          </div>
        )}
      </Card>

      {/* Transaction history */}
      <Card title="Transaction History" subtitle={`${history.length} transactions`} bodyNoPad>
        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <thead>
              <tr>{['ID','Merchant','Amount','Risk','Status','Date'].map(h => (
                <th key={h} className={styles.th}>{h}</th>
              ))}</tr>
            </thead>
            <tbody>
              {historyPage.map(t => (
                <tr key={t.id} className={styles.row} onClick={() => navigate(`${roleBase}/transactions/${t.id}`)}>
                  <td className={`${styles.td} ${styles.mono}`}>{t.id}</td>
                  <td className={styles.td}>{t.merchant}</td>
                  <td className={`${styles.td} ${styles.bold}`}>{fmtAmt(t.amount, t.currency)}</td>
                  <td className={styles.td}><RiskBadge level={t.riskLevel} /></td>
                  <td className={styles.td}><StatusBadge status={t.status} /></td>
                  <td className={`${styles.td} ${styles.muted}`}>{fmtDate(t.date)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Pagination {...historyPag} />
      </Card>
    </div>
  );
}

function Info({ icon: Icon, label, value, mono }) {
  return (
    <div className={styles.info}>
      <div className={styles.infoIcon}><Icon size={14} /></div>
      <span className={styles.infoLabel}>{label}</span>
      <span className={`${styles.infoValue} ${mono ? styles.infoMono : ''}`}>{value}</span>
    </div>
  );
}
