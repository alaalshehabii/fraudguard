/**
 * Pagination · generic page controls.
 */
import styles from './Pagination.module.css';
import { ChevronLeft, ChevronRight } from 'lucide-react';

export default function Pagination({
  page, totalPages, onPageChange, totalItems, pageSize,
  onPageSizeChange, pageSizeOptions = [10, 25, 50, 100],
}) {
  const hasSizer = typeof onPageSizeChange === 'function';
  if (totalPages <= 1 && !hasSizer) return null;

  const start = totalItems === 0 ? 0 : (page - 1) * pageSize + 1;
  const end   = Math.min(page * pageSize, totalItems);

  // Build visible page range
  const range = [];
  for (let i = Math.max(1, page - 2); i <= Math.min(totalPages, page + 2); i++) {
    range.push(i);
  }

  return (
    <div className={styles.pagination}>
      <div className={styles.left}>
        {hasSizer && (
          <label className={styles.sizer}>
            Rows
            <select
              className={styles.sizeSelect}
              value={pageSize}
              onChange={e => onPageSizeChange(Number(e.target.value))}
              aria-label="Rows per page"
            >
              {pageSizeOptions.map(n => <option key={n} value={n}>{n}</option>)}
            </select>
          </label>
        )}
        <span className={styles.info}>
          Showing {start}–{end} of {totalItems}
        </span>
      </div>

      {totalPages > 1 && (
      <div className={styles.controls}>
        <button
          className={styles.btn}
          disabled={page === 1}
          onClick={() => onPageChange(page - 1)}
          aria-label="Previous page"
        >
          <ChevronLeft size={16} />
        </button>

        {range[0] > 1 && (
          <>
            <button className={styles.btn} onClick={() => onPageChange(1)}>1</button>
            {range[0] > 2 && <span className={styles.ellipsis}>…</span>}
          </>
        )}

        {range.map(p => (
          <button
            key={p}
            className={`${styles.btn} ${p === page ? styles.btnActive : ''}`}
            onClick={() => onPageChange(p)}
            aria-current={p === page ? 'page' : undefined}
          >
            {p}
          </button>
        ))}

        {range[range.length - 1] < totalPages && (
          <>
            {range[range.length - 1] < totalPages - 1 && <span className={styles.ellipsis}>…</span>}
            <button className={styles.btn} onClick={() => onPageChange(totalPages)}>{totalPages}</button>
          </>
        )}

        <button
          className={styles.btn}
          disabled={page === totalPages}
          onClick={() => onPageChange(page + 1)}
          aria-label="Next page"
        >
          <ChevronRight size={16} />
        </button>
      </div>
      )}
    </div>
  );
}
