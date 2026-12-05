import { useEffect, useState } from 'react';

const PAGE_SIZE = 10;

export default function useTablePagination(items, resetKey) {
  const [page, setPage] = useState(1);
  const pageCount = Math.max(1, Math.ceil(items.length / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount);
  const startIndex = (currentPage - 1) * PAGE_SIZE;

  useEffect(() => {
    setPage(1);
  }, [resetKey]);

  useEffect(() => {
    setPage((current) => Math.min(current, pageCount));
  }, [pageCount]);

  return {
    pageItems: items.slice(startIndex, startIndex + PAGE_SIZE),
    page: currentPage,
    pageCount,
    pageSize: PAGE_SIZE,
    totalItems: items.length,
    setPage,
  };
}
