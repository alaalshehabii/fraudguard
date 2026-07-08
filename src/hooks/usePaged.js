/**
 * usePaged · client-side pagination helper.
 * Returns the current page slice plus the props the <Pagination> component needs,
 * including a rows-per-page selector.
 */
import { useState, useEffect, useMemo } from 'react';

export function usePaged(items, initialSize = 10) {
  const [pageSize, setPageSize] = useState(initialSize);
  const [page, setPage] = useState(1);

  const totalItems = items.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));

  // Snap back to a valid page if the list shrank (e.g. after filtering).
  useEffect(() => {
    if (page > totalPages) setPage(1);
  }, [totalPages, page]);

  const pageData = useMemo(
    () => items.slice((page - 1) * pageSize, page * pageSize),
    [items, page, pageSize],
  );

  const paginationProps = {
    page,
    totalPages,
    totalItems,
    pageSize,
    onPageChange: setPage,
    onPageSizeChange: (n) => { setPageSize(n); setPage(1); },
  };

  return { pageData, paginationProps, setPage };
}
