/**
 * TransactionTable · reusable table with search, sort, filter, and pagination.
 * Used by Analyst, Manager, and Admin pages.
 */
import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, ArrowUpDown, ArrowUp, ArrowDown, SlidersHorizontal } from 'lucide-react';
import RiskBadge   from '../ui/RiskBadge';
import StatusBadge from '../ui/StatusBadge';
import Pagination  from '../ui/Pagination';
import EmptyState  from '../ui/EmptyState';
import { useData } from '../../context/DataContext';
import styles from './TransactionTable.module.css';

function fmt(dateStr) {
  return new Date(dateStr).toLocaleDateString('en-GB', {
    day: '2-digit', month: 'short', year: 'numeric',
  });
}

function fmtAmt(n, ccy) {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: ccy, maximumFractionDigits: 0 }).format(n);
}

export default function TransactionTable({ filterByStatus, detailBase = '/analyst/transactions' }) {
  const navigate = useNavigate();
  const { transactions } = useData();
  const customerBase = detailBase.replace('/transactions', '/customers');

  const [search,     setSearch]     = useState('');
  const [riskFilter, setRiskFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState(filterByStatus || 'all');
  const [sortField,  setSortField]  = useState('date');
  const [sortDir,    setSortDir]    = useState('desc');
  const [page,       setPage]       = useState(1);
  const [pageSize,   setPageSize]   = useState(15);
  const [showFilters, setShowFilters] = useState(false);

  function toggleSort(field) {
    if (sortField === field) {
      setSortDir(d => d === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDir('desc');
    }
    setPage(1);
  }

  function SortIcon({ field }) {
    if (sortField !== field) return <ArrowUpDown size={13} style={{ opacity: 0.4 }} />;
    return sortDir === 'asc'
      ? <ArrowUp size={13} style={{ color: 'var(--primary)' }} />
      : <ArrowDown size={13} style={{ color: 'var(--primary)' }} />;
  }

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    return transactions.filter(t => {
      const matchSearch = !q ||
        t.id.toLowerCase().includes(q) ||
        t.customerName.toLowerCase().includes(q) ||
        t.merchant.toLowerCase().includes(q) ||
        t.country.toLowerCase().includes(q) ||
        t.iban.toLowerCase().includes(q);
      const matchRisk   = riskFilter === 'all'   || t.riskLevel === riskFilter;
      const matchStatus = statusFilter === 'all' || t.status   === statusFilter;
      return matchSearch && matchRisk && matchStatus;
    });
  }, [transactions, search, riskFilter, statusFilter]);

  const sorted = useMemo(() => {
    return [...filtered].sort((a, b) => {
      let va, vb;
      if (sortField === 'date')      { va = new Date(a.date); vb = new Date(b.date); }
      else if (sortField === 'risk') { va = a.riskScore; vb = b.riskScore; }
      else if (sortField === 'amount') { va = a.amount; vb = b.amount; }
      else { return 0; }
      return sortDir === 'asc' ? va - vb : vb - va;
    });
  }, [filtered, sortField, sortDir]);

  const totalPages = Math.max(1, Math.ceil(sorted.length / pageSize));
  const pageData   = sorted.slice((page - 1) * pageSize, page * pageSize);

  function handleSearch(e) { setSearch(e.target.value); setPage(1); }

  return (
    <div className={styles.wrapper}>
      {/* ── Toolbar ── */}
      <div className={styles.toolbar}>
        <div className={styles.searchBox}>
          <Search size={15} className={styles.searchIcon} />
          <input
            type="text"
            className={styles.searchInput}
            placeholder="Search by ID, customer, merchant, country…"
            value={search}
            onChange={handleSearch}
          />
        </div>

        <button
          className={`${styles.filterToggle} ${showFilters ? styles.filterToggleActive : ''}`}
          onClick={() => setShowFilters(v => !v)}
        >
          <SlidersHorizontal size={15} />
          Filters
        </button>
      </div>

      {/* ── Filter row ── */}
      {showFilters && (
        <div className={styles.filterRow}>
          <div className={styles.filterGroup}>
            <label className={styles.filterLabel}>Risk Level</label>
            <select
              className={styles.select}
              value={riskFilter}
              onChange={e => { setRiskFilter(e.target.value); setPage(1); }}
            >
              <option value="all">All Risks</option>
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
              <option value="critical">Critical</option>
            </select>
          </div>

          {!filterByStatus && (
            <div className={styles.filterGroup}>
              <label className={styles.filterLabel}>Status</label>
              <select
                className={styles.select}
                value={statusFilter}
                onChange={e => { setStatusFilter(e.target.value); setPage(1); }}
              >
                <option value="all">All Statuses</option>
                <option value="pending">Pending</option>
                <option value="approved">Approved</option>
                <option value="rejected">Rejected</option>
                <option value="escalated">Escalated</option>
              </select>
            </div>
          )}

          <button
            className={styles.clearBtn}
            onClick={() => { setSearch(''); setRiskFilter('all'); setStatusFilter(filterByStatus || 'all'); setPage(1); }}
          >
            Clear
          </button>
        </div>
      )}

      {/* ── Count bar ── */}
      <div className={styles.countBar}>
        <span>{sorted.length} transaction{sorted.length !== 1 ? 's' : ''}</span>
      </div>

      {/* ── Table ── */}
      <div className={styles.tableWrap}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th className={styles.th}>Transaction ID</th>
              <th className={styles.th}>Customer</th>
              <th className={styles.th}>Merchant</th>
              <th className={`${styles.th} ${styles.sortable}`} onClick={() => toggleSort('amount')}>
                Amount <SortIcon field="amount" />
              </th>
              <th className={styles.th}>Country</th>
              <th className={`${styles.th} ${styles.sortable}`} onClick={() => toggleSort('risk')}>
                Risk <SortIcon field="risk" />
              </th>
              <th className={styles.th}>Status</th>
              <th className={`${styles.th} ${styles.sortable}`} onClick={() => toggleSort('date')}>
                Date <SortIcon field="date" />
              </th>
              <th className={styles.th}>Action</th>
            </tr>
          </thead>
          <tbody>
            {pageData.length === 0 ? (
              <tr>
                <td colSpan={9}>
                  <EmptyState title="No transactions found" message="Try adjusting your search or filters." />
                </td>
              </tr>
            ) : pageData.map(t => (
              <tr key={t.id} className={styles.row}>
                <td className={`${styles.td} ${styles.txnId}`}>{t.id}</td>
                <td className={styles.td}>
                  <button
                    className={styles.customerLink}
                    onClick={() => navigate(`${customerBase}/${t.customerId}`)}
                    title="View customer 360"
                  >
                    {t.customerName}
                  </button>
                  <p className={styles.customerSub}>{t.bank}</p>
                </td>
                <td className={styles.td}>
                  <p className={styles.merchant}>{t.merchant}</p>
                  <p className={styles.category}>{t.category}</p>
                </td>
                <td className={`${styles.td} ${styles.amount}`}>
                  {fmtAmt(t.amount, t.currency)}
                </td>
                <td className={styles.td}>{t.country}</td>
                <td className={styles.td}>
                  <div className={styles.riskCell}>
                    <RiskBadge level={t.riskLevel} />
                    <span className={styles.riskScore}>{t.riskScore}</span>
                  </div>
                </td>
                <td className={styles.td}><StatusBadge status={t.status} /></td>
                <td className={`${styles.td} ${styles.date}`}>{fmt(t.date)}</td>
                <td className={styles.td}>
                  <button
                    className={styles.viewBtn}
                    onClick={() => navigate(`${detailBase}/${t.id}`)}
                  >
                    View
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Pagination
        page={page}
        totalPages={totalPages}
        onPageChange={setPage}
        totalItems={sorted.length}
        pageSize={pageSize}
        onPageSizeChange={(n) => { setPageSize(n); setPage(1); }}
      />
    </div>
  );
}
