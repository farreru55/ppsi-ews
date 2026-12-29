import React, { useEffect, useState } from 'react';
import { api } from '../api';
import { Download, Lock, Search } from 'lucide-react';
import TablePagination from '../components/TablePagination';
import useTablePagination from '../hooks/useTablePagination';

const CURRENT_YEAR = new Date().getFullYear();
const CURRENT_QUARTER = Math.floor(new Date().getMonth() / 3) + 1;

export default function DosenDashboard({
  advisees,
  filteredAdvisees,
  searchQuery,
  setSearchQuery,
  statusFilter,
  setStatusFilter,
  sortOrder,
  setSortOrder,
  setDrawerStudent,
  setCounselingStudent,
  counselingLogs,
  showToastMessage,
}) {
  const [year, setYear] = useState(CURRENT_YEAR);
  const [quarter, setQuarter] = useState(CURRENT_QUARTER);
  const [report, setReport] = useState(null);
  const [reportError, setReportError] = useState('');
  const [isLoadingReport, setIsLoadingReport] = useState(false);
  const matrixPagination = useTablePagination(
    filteredAdvisees,
    `${searchQuery}|${statusFilter}|${sortOrder}`
  );
  const reportRows = report?.riwayat || [];
  const reportPagination = useTablePagination(
    reportRows,
    `${year}-${quarter}-${reportRows.length}`
  );

  useEffect(() => {
    let active = true;
    setIsLoadingReport(true);
    setReportError('');
    api.getDoswalReport(year, quarter)
      .then((data) => {
        if (active) setReport(data);
      })
      .catch((error) => {
        if (active) {
          setReport(null);
          setReportError(error.message || 'Gagal memuat laporan triwulanan.');
        }
      })
      .finally(() => {
        if (active) setIsLoadingReport(false);
      });
    return () => { active = false; };
  }, [year, quarter, counselingLogs]);

  const handleDownloadReport = async () => {
    try {
      const file = await api.downloadDoswalReport(year, quarter);
      const url = URL.createObjectURL(file);
      const link = document.createElement('a');
      link.href = url;
      link.download = `laporan-konseling-${year}-TW${quarter}.pdf`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      showToastMessage(`Laporan perwalian & konseling TW${quarter}/${year} berhasil diunduh.`);
    } catch (error) {
      showToastMessage(error.message || 'Gagal mengunduh laporan PDF.', 'error');
    }
  };

  return (
    <>
              <div id="sec-matriks" className="flex flex-wrap items-end justify-between gap-4 scroll-mt-24">
                <div>
                  <p className="text-[11px] font-bold tracking-[0.16em] text-[#C8102E] uppercase mb-1">
                    DASHBOARD DOSEN WALI
                  </p>
                  <h1 className="text-2xl sm:text-[28px] font-bold text-slate-900 tracking-tight">
                    Mahasiswa Berisiko
                  </h1>
                  <p className="text-sm text-slate-500 mt-0.5">
                    Prioritaskan mahasiswa perwalian berstatus Kuning dan Merah berdasarkan skor risiko tertinggi.
                  </p>
                </div>

                <div className="bg-white border border-slate-200/80 rounded-2xl px-4 py-2.5 text-right shadow-xs">
                  <p className="text-[10px] font-bold tracking-wider text-slate-400 uppercase">
                    {filteredAdvisees.length} MAHASISWA DITAMPILKAN
                  </p>
                  <p className="text-sm font-bold text-slate-800">
                    {counselingLogs.length} counseling_log
                  </p>
                </div>
              </div>

              {/* At-Risk Student Matrix Card */}
              <section className="bg-white rounded-3xl border border-slate-200/80 p-6 sm:p-7 shadow-xs">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
                  <div>
                    <p className="text-[11px] font-bold tracking-wider text-slate-400 uppercase">
                      AT-RISK STUDENT MATRIX
                    </p>
                    <h3 className="text-lg font-bold text-slate-900">Matriks prioritas mahasiswa</h3>
                  </div>

                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-rose-50 text-[#C8102E] border border-rose-200/70">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#C8102E]" />
                    {advisees.filter((a) => a.status === 'MERAH').length} Red Alert
                  </span>
                </div>

                {/* Filter Bar */}
                <div className="flex flex-col sm:flex-row gap-3 mb-6">
                  <div className="relative flex-1">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Cari nama atau NIM..."
                      className="w-full pl-10 pr-4 py-2.5 text-sm border border-slate-200 rounded-xl focus:outline-none focus:border-[#C8102E]"
                    />
                  </div>
                  <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    className="px-4 py-2.5 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-[#C8102E]"
                  >
                    <option value="SEMUA">Semua Status</option>
                    <option value="MERAH">Merah (Red Alert)</option>
                    <option value="KUNING">Kuning (Waspada)</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => setSortOrder(sortOrder === 'DESC' ? 'ASC' : 'DESC')}
                    className="px-4 py-2.5 text-sm font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl transition cursor-pointer"
                  >
                    {sortOrder === 'DESC' ? 'Skor tertinggi' : 'Skor terendah'}
                  </button>
                </div>

                {/* Tabel Mahasiswa */}
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-slate-100 text-[11px] font-bold tracking-wider text-slate-400 uppercase">
                        <th className="pb-3.5 pr-4">MAHASISWA</th>
                        <th className="pb-3.5 px-4">ANGKATAN</th>
                        <th className="pb-3.5 px-4">SKOR</th>
                        <th className="pb-3.5 px-4">STATUS</th>
                        <th className="pb-3.5 px-4">PEMICU UTAMA</th>
                        <th className="pb-3.5 pl-4 text-right">AKSI</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-sm">
                      {matrixPagination.pageItems.map((mhs) => (
                        <tr key={mhs.nim} className="hover:bg-slate-50/70 transition">
                          <td className="py-4 pr-4">
                            <div className="flex items-center gap-3">
                              <div className="w-9 h-9 rounded-full bg-slate-100 text-slate-600 font-bold text-xs flex items-center justify-center shrink-0">
                                {mhs.initials}
                              </div>
                              <div>
                                <p className="font-bold text-slate-900">{mhs.nama}</p>
                                <p className="text-xs text-slate-400">{mhs.nim}</p>
                              </div>
                            </div>
                          </td>
                          <td className="py-4 px-4 text-slate-600">{mhs.angkatan}</td>
                          <td className="py-4 px-4">
                            <span className="font-extrabold text-[#C8102E]">{mhs.skor}</span>
                            <span className="text-xs text-slate-400"> / 100</span>
                          </td>
                          <td className="py-4 px-4">
                            {mhs.status === 'MERAH' ? (
                              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-rose-50 text-[#C8102E]">
                                <span className="w-1.5 h-1.5 rounded-full bg-[#C8102E]" />
                                Merah
                              </span>
                            ) : mhs.status === 'KUNING' ? (
                              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-800">
                                <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                                Kuning
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-800">
                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                                Hijau
                              </span>
                            )}
                          </td>
                          <td className="py-4 px-4 text-slate-600">{mhs.pemicuUtama}</td>
                          <td className="py-4 pl-4 text-right">
                            <div className="inline-flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => setDrawerStudent(mhs)}
                                className="px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl transition cursor-pointer"
                              >
                                Detail trigger
                              </button>
                              <button
                                type="button"
                                onClick={() => setCounselingStudent(mhs)}
                                className="px-3 py-1.5 text-xs font-semibold text-[#C8102E] bg-rose-50 hover:bg-rose-100 rounded-xl transition cursor-pointer"
                              >
                                Konseling
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                      {filteredAdvisees.length === 0 && (
                        <tr><td colSpan="6" className="py-8 text-center text-sm text-slate-400">Tidak ada mahasiswa sesuai filter.</td></tr>
                      )}
                    </tbody>
                  </table>
                </div>
                <TablePagination {...matrixPagination} />
              </section>

              {/* Riwayat Konseling Terbaru (Append-Only BRL-16) */}
              <section id="sec-konseling" className="bg-white rounded-3xl border border-slate-200/80 p-6 sm:p-7 shadow-xs scroll-mt-24">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <p className="text-[11px] font-bold tracking-wider text-slate-400 uppercase">
                      COUNSELING_LOG (APPEND-ONLY)
                    </p>
                    <h3 className="text-lg font-bold text-slate-900">Riwayat Tindak Lanjut Konseling</h3>
                  </div>
                  <span className="text-xs text-slate-400 flex items-center gap-1">
                    <Lock className="w-3.5 h-3.5" /> Tidak dapat dihapus (BRL-16)
                  </span>
                </div>

                <div className="space-y-3">
                  {counselingLogs.length === 0 ? (
                    <p className="py-6 text-center text-sm text-slate-400">
                      Belum ada riwayat konseling dari akun ini.
                    </p>
                  ) : (
                    counselingLogs.map((log) => (
                      <div key={log.id} className="p-4 rounded-2xl bg-slate-50/80 border border-slate-200/70">
                        <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                          <p className="text-sm font-bold text-slate-900">
                            {log.nama} <span className="text-xs font-normal text-slate-500">({log.nim})</span>
                          </p>
                          <span className="text-xs font-medium text-slate-500">
                            Pertemuan: {log.tanggal} • Target Evaluasi: {log.target}
                          </span>
                        </div>
                        <p className="text-xs text-slate-600">
                          <span className="font-semibold">Kendala:</span> {log.kendala}
                        </p>
                        <p className="text-xs text-slate-700 mt-1">
                          <span className="font-semibold text-[#C8102E]">Rekomendasi:</span> {log.rekomendasi}
                        </p>
                      </div>
                    ))
                  )}
                </div>
              </section>

              <section id="sec-laporan-konseling" className="bg-white rounded-3xl border border-slate-200/80 p-6 sm:p-7 shadow-xs scroll-mt-24">
                <div className="flex flex-wrap items-end justify-between gap-4 mb-5">
                  <div>
                    <p className="text-[11px] font-bold tracking-wider text-slate-400 uppercase">LAPORAN PERIODIK</p>
                    <h3 className="text-lg font-bold text-slate-900">Laporan Konseling (3 Bulanan)</h3>
                  </div>
                  <div className="flex flex-wrap items-end gap-3">
                    <label className="text-xs font-semibold text-slate-600">
                      Tahun
                      <input
                        type="number"
                        min="2000"
                        max="2200"
                        value={year}
                        onChange={(event) => { setIsLoadingReport(true); setReport(null); setReportError(''); setYear(Number(event.target.value)); }}
                        className="block mt-1 w-28 px-3 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:border-[#C8102E]"
                      />
                    </label>
                    <label className="text-xs font-semibold text-slate-600">
                      Periode Triwulan
                      <select
                        value={quarter}
                        onChange={(event) => { setIsLoadingReport(true); setReport(null); setReportError(''); setQuarter(Number(event.target.value)); }}
                        className="block mt-1 px-3 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:border-[#C8102E]"
                      >
                        <option value="1">Triwulan I: Jan–Mar</option>
                        <option value="2">Triwulan II: Apr–Jun</option>
                        <option value="3">Triwulan III: Jul–Sep</option>
                        <option value="4">Triwulan IV: Okt–Des</option>
                      </select>
                    </label>
                    <button
                      type="button"
                      onClick={handleDownloadReport}
                      disabled={isLoadingReport}
                      className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-[#C8102E] hover:bg-[#A50D26] rounded-xl transition disabled:opacity-50"
                    >
                      <Download className="w-4 h-4" />
                      Download Laporan PDF
                    </button>
                  </div>
                </div>

                {reportError && <p className="mb-4 p-3 text-sm text-red-700 bg-red-50 rounded-xl">{reportError}</p>}
                <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 mb-5">
                  {[
                    ['Mahasiswa perwalian aktif', report?.totalMahasiswaPerwalianAktif ?? '—'],
                    ['Mahasiswa dikonseling', report?.totalDikonseling ?? '—'],
                    ['Risiko Hijau', report?.distribusiStatusRisiko?.HIJAU ?? '—'],
                    ['Risiko Kuning', report?.distribusiStatusRisiko?.KUNING ?? '—'],
                    ['Risiko Merah', report?.distribusiStatusRisiko?.MERAH ?? '—'],
                  ].map(([label, value]) => (
                    <div key={label} className="p-4 rounded-2xl bg-slate-50 border border-slate-200/70">
                      <p className="text-xs text-slate-500">{label}</p>
                      <p className="text-2xl font-bold text-slate-900 mt-1">{isLoadingReport ? '…' : value}</p>
                    </div>
                  ))}
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-slate-100 text-[11px] font-bold tracking-wider text-slate-400 uppercase">
                        <th className="pb-3 pr-4">TANGGAL</th>
                        <th className="pb-3 px-4">NIM & NAMA MAHASISWA</th>
                        <th className="pb-3 px-4">KENDALA UTAMA</th>
                        <th className="pb-3 px-4">REKOMENDASI TINDAK LANJUT</th>
                        <th className="pb-3 pl-4">TARGET EVALUASI</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-sm">
                      {reportPagination.pageItems.map((row, index) => (
                        <tr key={`${row.nim}-${row.tanggal}-${index}`} className="align-top">
                          <td className="py-3 pr-4 whitespace-nowrap text-slate-600">{row.tanggal}</td>
                          <td className="py-3 px-4">
                            <p className="font-semibold text-slate-900">{row.nama_mahasiswa}</p>
                            <p className="text-xs text-slate-500">{row.nim} · {row.angkatan} · {row.status_risiko}</p>
                          </td>
                          <td className="py-3 px-4 text-slate-600 min-w-48">{row.kendala}</td>
                          <td className="py-3 px-4 text-slate-600 min-w-48">{row.rekomendasi}</td>
                          <td className="py-3 pl-4 whitespace-nowrap text-slate-600">{row.target || '—'}</td>
                        </tr>
                      ))}
                      {!isLoadingReport && reportRows.length === 0 && (
                        <tr><td colSpan="5" className="py-8 text-center text-sm text-slate-400">Belum ada catatan konseling pada triwulan ini.</td></tr>
                      )}
                    </tbody>
                  </table>
                </div>
                <TablePagination {...reportPagination} />
              </section>
    </>
  );
}
