import React from 'react';

export default function TablePagination({ page, pageCount, pageSize, totalItems, setPage }) {
  if (totalItems === 0) return null;

  const firstItem = (page - 1) * pageSize + 1;
  const lastItem = Math.min(page * pageSize, totalItems);

  return (
    <nav className="flex flex-wrap items-center justify-between gap-3 pt-4" aria-label="Navigasi halaman tabel">
      <p className="text-xs text-slate-500">
        Menampilkan <span className="font-semibold text-slate-700">{firstItem}–{lastItem}</span> dari{' '}
        <span className="font-semibold text-slate-700">{totalItems}</span> data
      </p>
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => setPage((current) => Math.max(1, current - 1))}
          disabled={page === 1}
          className="px-3 py-1.5 text-xs font-semibold text-slate-700 border border-slate-200 rounded-lg disabled:opacity-40 disabled:cursor-not-allowed hover:bg-slate-50"
        >
          Sebelumnya
        </button>
        <span className="min-w-20 text-center text-xs text-slate-500">
          Halaman {page} / {pageCount}
        </span>
        <button
          type="button"
          onClick={() => setPage((current) => Math.min(pageCount, current + 1))}
          disabled={page === pageCount}
          className="px-3 py-1.5 text-xs font-semibold text-slate-700 border border-slate-200 rounded-lg disabled:opacity-40 disabled:cursor-not-allowed hover:bg-slate-50"
        >
          Berikutnya
        </button>
      </div>
    </nav>
  );
}
