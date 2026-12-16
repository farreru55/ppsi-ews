import React, { useEffect, useState } from 'react';
import { Clock, FileText, Plus, Search, X } from 'lucide-react';
import { api } from '../api';
import TablePagination from '../components/TablePagination';
import useTablePagination from '../hooks/useTablePagination';

const stages = ['Proposal', 'Sempro', 'Bimbingan', 'Semhas', 'Sidang', 'Yudisium'];
const inputClass = 'w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl focus:outline-none focus:border-[#C8102E]';
const getLocalDateString = () => {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};
const TODAY = getLocalDateString();

export default function DosbingDashboard({
  setDrawerStudent,
  setCounselingStudent,
  showToastMessage,
}) {
  const [students, setStudents] = useState([]);
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState(null);
  const [showBimbinganModal, setShowBimbinganModal] = useState(false);
  const [history, setHistory] = useState([]);
  const [bimbinganLogs, setBimbinganLogs] = useState([]);
  const [isLoadingBimbinganLogs, setIsLoadingBimbinganLogs] = useState(true);
  const [bimbinganLogsError, setBimbinganLogsError] = useState('');
  const [bimbinganRefreshKey, setBimbinganRefreshKey] = useState(0);
  const [showHistory, setShowHistory] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [form, setForm] = useState({
    nim: '',
    tgl_bimbingan: TODAY,
    topik: '',
    catatan: '',
    tahap_milestone: '',
  });

  const loadStudents = async () => {
    setLoading(true);
    setError('');
    try {
      setStudents(await api.getDosbingStudents());
    } catch (requestError) {
      setError(requestError.message || 'Gagal memuat mahasiswa bimbingan.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    api.getDosbingStudents()
      .then((data) => {
        if (active) setStudents(data);
      })
      .catch((requestError) => {
        if (active) setError(requestError.message || 'Gagal memuat mahasiswa bimbingan.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    let active = true;
    setIsLoadingBimbinganLogs(true);
    setBimbinganLogsError('');
    api.getDosbingBimbinganHistory()
      .then((data) => {
        if (active) setBimbinganLogs(data);
      })
      .catch((requestError) => {
        if (active) {
          setBimbinganLogs([]);
          setBimbinganLogsError(requestError.message || 'Gagal memuat riwayat bimbingan TA.');
        }
      })
      .finally(() => {
        if (active) setIsLoadingBimbinganLogs(false);
      });
    return () => { active = false; };
  }, [bimbinganRefreshKey]);

  const visibleStudents = students.filter((student) =>
    `${student.nama} ${student.nim}`.toLowerCase().includes(search.toLowerCase())
  );
  const studentPagination = useTablePagination(visibleStudents, search);
  const bimbinganPagination = useTablePagination(bimbinganLogs, bimbinganRefreshKey);
  const selectedStudent = students.find((student) => student.nim === form.nim);

  const openHistory = async (student) => {
    setSelected(student);
    setShowHistory(true);
    try {
      setHistory(await api.getDosbingHistory(student.nim));
    } catch (requestError) {
      setHistory([]);
      showToastMessage(requestError.message || 'Gagal memuat riwayat bimbingan.', 'error');
    }
  };

  const saveBimbingan = async (event) => {
    event.preventDefault();
    try {
      await api.createDosbingSession(form);
      setBimbinganRefreshKey((current) => current + 1);
      setForm({ nim: '', tgl_bimbingan: TODAY, topik: '', catatan: '', tahap_milestone: '' });
      setSelected(null);
      setShowBimbinganModal(false);
      await loadStudents();
      showToastMessage('Bimbingan TA berhasil dicatat dan progres diperbarui.');
    } catch (requestError) {
      showToastMessage(requestError.message || 'Gagal menyimpan bimbingan TA.', 'error');
    }
  };

  const renderRisk = (status) => {
    const styles = status === 'MERAH' ? 'bg-rose-50 text-[#C8102E]' : status === 'KUNING' ? 'bg-amber-50 text-amber-800' : 'bg-emerald-50 text-emerald-800';
    return <span className={`inline-flex px-2.5 py-1 rounded-full text-xs font-semibold ${styles}`}>{status}</span>;
  };

  return (
    <>
      <div id="sec-dosbing" className="flex flex-wrap items-end justify-between gap-4 scroll-mt-24">
        <div>
          <p className="text-[11px] font-bold tracking-[0.16em] text-[#C8102E] uppercase mb-1">DASHBOARD DOSEN PEMBIMBING</p>
          <h1 className="text-2xl sm:text-[28px] font-bold text-slate-900 tracking-tight">Mahasiswa Bimbingan TA</h1>
          <p className="text-sm text-slate-500 mt-0.5">Pantau milestone, progres bimbingan, dan tindak lanjut mahasiswa.</p>
        </div>
        <button
          type="button"
          onClick={() => { setSelected(null); setShowBimbinganModal(true); setForm((current) => ({ ...current, nim: '', topik: '', catatan: '', tahap_milestone: '' })); }}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#C8102E] hover:bg-[#A50D26] rounded-xl transition"
        >
          <Plus className="w-4 h-4" /> Input Bimbingan
        </button>
      </div>

      <section className="bg-white rounded-3xl border border-slate-200/80 p-6 sm:p-7 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
          <div>
            <p className="text-[11px] font-bold tracking-wider text-slate-400 uppercase">DOSBING_TA • RELASI AKTIF</p>
            <h2 className="text-lg font-bold text-slate-900">Daftar mahasiswa bimbingan</h2>
          </div>
          <div className="relative w-full sm:max-w-xs">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Cari nama atau NIM..." className={`${inputClass} pl-10`} />
          </div>
        </div>
        {error && <p className="mb-4 p-3 text-sm text-red-700 bg-red-50 rounded-xl">{error}</p>}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[900px]">
            <thead>
              <tr className="border-b border-slate-100 text-[11px] font-bold tracking-wider text-slate-400 uppercase">
                <th className="pb-3 pr-4">NIM & NAMA</th><th className="pb-3 px-4">JUDUL TA</th>
                <th className="pb-3 px-4">TAHAP MILESTONE</th><th className="pb-3 px-4">PROGRES BIMBINGAN</th>
                <th className="pb-3 px-4">STATUS RISIKO</th><th className="pb-3 pl-4 text-right">AKSI</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {studentPagination.pageItems.map((student) => (
                <tr key={student.nim} className="hover:bg-slate-50/70 align-top">
                  <td className="py-4 pr-4">
                    <p className="font-bold text-slate-900">{student.nama}</p>
                    <p className="text-xs text-slate-500">{student.nim} · Angkatan {student.angkatan}</p>
                  </td>
                  <td className="py-4 px-4 max-w-56 text-slate-600">{student.judul}</td>
                  <td className="py-4 px-4 text-slate-600">{student.tahap_milestone || 'Belum ditentukan'}</td>
                  <td className="py-4 px-4 whitespace-nowrap">
                    <p className="font-bold text-slate-800">{student.bimbingan_terverifikasi} / {student.bimbingan_minimal}</p>
                    <p className={`text-xs mt-1 ${student.hari_tanpa_bimbingan > 30 ? 'text-[#C8102E] font-semibold' : 'text-slate-500'}`}>
                      {student.hari_tanpa_bimbingan > 30 && <Clock className="w-3 h-3 inline mr-1" />}
                      {student.hari_tanpa_bimbingan} hari tanpa bimbingan{student.hari_tanpa_bimbingan > 30 ? ' • Perlu tindak lanjut' : ''}
                    </p>
                  </td>
                  <td className="py-4 px-4">{renderRisk(student.status_risiko)}</td>
                  <td className="py-4 pl-4">
                    <div className="flex justify-end gap-2 flex-wrap">
                      <button type="button" onClick={() => setDrawerStudent(student)} className="px-3 py-1.5 text-xs font-semibold text-slate-700 border border-slate-200 rounded-xl">Detail Trigger</button>
                      <button type="button" onClick={() => setCounselingStudent(student)} className="px-3 py-1.5 text-xs font-semibold text-[#C8102E] bg-rose-50 rounded-xl">Konseling</button>
                      <button type="button" onClick={() => { setForm((current) => ({ ...current, nim: student.nim })); setSelected(student); setShowBimbinganModal(true); }} className="px-3 py-1.5 text-xs font-semibold text-white bg-[#C8102E] rounded-xl">+ Bimbingan</button>
                      <button type="button" onClick={() => openHistory(student)} className="px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 rounded-xl">Riwayat</button>
                    </div>
                  </td>
                </tr>
              ))}
              {!loading && visibleStudents.length === 0 && <tr><td colSpan="6" className="py-8 text-center text-sm text-slate-400">Tidak ada mahasiswa bimbingan aktif.</td></tr>}
              {loading && <tr><td colSpan="6" className="py-8 text-center text-sm text-slate-400">Memuat daftar mahasiswa...</td></tr>}
            </tbody>
          </table>
        </div>
        <TablePagination {...studentPagination} />
      </section>

      <section id="sec-bimbingan-history" className="bg-white rounded-3xl border border-slate-200/80 p-6 sm:p-7 shadow-xs scroll-mt-24">
        <div className="flex items-center justify-between gap-3 mb-5">
          <div>
            <p className="text-[11px] font-bold tracking-wider text-slate-400 uppercase">BIMBINGAN_LOG • TA</p>
            <h2 className="text-lg font-bold text-slate-900">Riwayat Bimbingan TA</h2>
            <p className="text-sm text-slate-500 mt-0.5">Sesi bimbingan TA mahasiswa bimbingan aktif Anda.</p>
          </div>
          <span className="inline-flex items-center gap-2 text-xs font-semibold text-slate-500">
            <FileText className="w-4 h-4 text-[#C8102E]" />
            {bimbinganLogs.length} sesi
          </span>
        </div>
        {bimbinganLogsError && <p className="mb-4 p-3 text-sm text-red-700 bg-red-50 rounded-xl">{bimbinganLogsError}</p>}
        {isLoadingBimbinganLogs ? (
          <p className="py-8 text-center text-sm text-slate-400">Memuat riwayat bimbingan TA...</p>
        ) : bimbinganLogs.length === 0 ? (
          <p className="py-8 text-center text-sm text-slate-400">Belum ada riwayat bimbingan TA untuk mahasiswa bimbingan aktif.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[980px]">
              <thead>
                <tr className="border-b border-slate-100 text-[11px] font-bold tracking-wider text-slate-400 uppercase">
                  <th className="pb-3 pr-4">TANGGAL</th>
                  <th className="pb-3 px-4">MAHASISWA</th>
                  <th className="pb-3 px-4">TOPIK BIMBINGAN</th>
                  <th className="pb-3 px-4">CATATAN</th>
                  <th className="pb-3 px-4">UPDATE MILESTONE</th>
                  <th className="pb-3 pl-4">DOSEN PEMBIMBING</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {bimbinganPagination.pageItems.map((entry) => (
                  <tr key={entry.bimbingan_id} className="align-top">
                    <td className="py-3 pr-4 whitespace-nowrap text-slate-600">{entry.tgl_bimbingan}</td>
                    <td className="py-3 px-4">
                      <p className="font-semibold text-slate-900">{entry.nama_mahasiswa}</p>
                      <p className="text-xs text-slate-500">{entry.nim} · Angkatan {entry.angkatan}</p>
                    </td>
                    <td className="py-3 px-4 text-slate-600">{entry.topik}</td>
                    <td className="py-3 px-4 text-slate-600 whitespace-pre-wrap">{entry.catatan || '—'}</td>
                    <td className="py-3 px-4">
                      <span className={`inline-flex px-2.5 py-1 rounded-full text-xs font-semibold ${
                        entry.milestone_diperbarui === null
                          ? 'bg-slate-100 text-slate-500'
                          : entry.milestone_diperbarui
                            ? 'bg-emerald-50 text-emerald-800'
                            : 'bg-slate-100 text-slate-600'
                      }`}>
                        {entry.milestone_diperbarui === null
                          ? 'Belum tercatat'
                          : entry.milestone_diperbarui
                            ? `Ya${entry.tahap_milestone ? ` · ${entry.tahap_milestone}` : ''}`
                            : 'Tidak'}
                      </span>
                    </td>
                    <td className="py-3 pl-4 text-slate-600">{entry.nama_dosen || entry.nidn}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {!isLoadingBimbinganLogs && <TablePagination {...bimbinganPagination} />}
      </section>

      {showBimbinganModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-[1px]">
          <div className="w-full max-w-lg bg-white rounded-3xl shadow-2xl p-6 sm:p-8">
            <div className="flex items-start justify-between mb-5">
              <div><p className="text-[11px] font-bold tracking-wider text-[#C8102E] uppercase">DOSBING_TA</p><h2 className="text-xl font-bold text-slate-900">Modal Input Bimbingan TA</h2><p className="text-xs text-slate-500 mt-1">{selected?.nama || 'Pilih mahasiswa bimbingan'}</p></div>
              <button type="button" onClick={() => { setShowBimbinganModal(false); setSelected(null); }} className="p-2 text-slate-400 hover:bg-slate-100 rounded-xl"><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={saveBimbingan} className="space-y-4">
              <label className="block text-xs font-semibold text-slate-700">Mahasiswa
                <select required value={form.nim} onChange={(event) => setForm({ ...form, nim: event.target.value })} className={`${inputClass} mt-1.5`}>
                  <option value="">Pilih mahasiswa</option>{students.map((student) => <option key={student.nim} value={student.nim}>{student.nim} · {student.nama}</option>)}
                </select>
              </label>
              <label className="block text-xs font-semibold text-slate-700">Tanggal bimbingan
                <input required type="date" value={form.tgl_bimbingan} onChange={(event) => setForm({ ...form, tgl_bimbingan: event.target.value })} className={`${inputClass} mt-1.5`} />
              </label>
              <label className="block text-xs font-semibold text-slate-700">Topik pertemuan
                <input required maxLength="255" value={form.topik} onChange={(event) => setForm({ ...form, topik: event.target.value })} className={`${inputClass} mt-1.5`} placeholder="Contoh: Evaluasi hasil penelitian" />
              </label>
              <label className="block text-xs font-semibold text-slate-700">Catatan revisi
                <textarea rows="3" value={form.catatan} onChange={(event) => setForm({ ...form, catatan: event.target.value })} className={`${inputClass} mt-1.5`} placeholder="Catatan dan tindak lanjut pertemuan..." />
              </label>
              <label className="block text-xs font-semibold text-slate-700">Update milestone (opsional)
                <select value={form.tahap_milestone} onChange={(event) => setForm({ ...form, tahap_milestone: event.target.value })} className={`${inputClass} mt-1.5`}>
                  <option value="">Tidak mengubah milestone</option>{stages.map((stage) => <option key={stage}>{stage}</option>)}
                </select>
              </label>
              <div className="flex justify-end gap-2 pt-1">
                <button type="button" onClick={() => { setShowBimbinganModal(false); setSelected(null); }} className="px-4 py-2.5 text-xs font-semibold text-slate-600 border border-slate-200 rounded-xl">Batal</button>
                <button type="submit" disabled={!selectedStudent} className="px-5 py-2.5 text-xs font-semibold text-white bg-[#C8102E] hover:bg-[#A50D26] rounded-xl disabled:opacity-50">Simpan Bimbingan</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showHistory && (
        <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/30 backdrop-blur-[1px]">
          <aside className="w-full max-w-lg bg-white h-full shadow-2xl p-6 sm:p-7 overflow-y-auto">
            <div className="flex items-start justify-between pb-5 border-b border-slate-100">
              <div><p className="text-[11px] font-bold tracking-wider text-slate-400 uppercase">BIMBINGAN_LOG</p><h2 className="text-xl font-bold text-slate-900">Riwayat Bimbingan</h2><p className="text-xs text-slate-500 mt-1">{selected?.nama} · {selected?.nim}</p></div>
              <button type="button" onClick={() => setShowHistory(false)} className="p-2 text-slate-400 hover:bg-slate-100 rounded-xl"><X className="w-5 h-5" /></button>
            </div>
            <div className="space-y-3 mt-5">
              {history.length ? history.map((entry) => (
                <article key={entry.id} className="p-4 rounded-2xl bg-slate-50 border border-slate-200/70">
                  <p className="text-xs text-slate-500">{entry.tgl_bimbingan}</p>
                  <h3 className="font-bold text-slate-900 mt-1">{entry.topik}</h3>
                  <p className="text-sm text-slate-600 mt-2 whitespace-pre-wrap">{entry.catatan || 'Tidak ada catatan revisi.'}</p>
                  <p className="text-xs text-slate-600 mt-3">
                    Update milestone:{' '}
                    <span className="font-semibold">
                      {entry.milestone_diperbarui === null
                        ? 'Belum tercatat'
                        : entry.milestone_diperbarui
                          ? `Ya${entry.tahap_milestone ? ` — ${entry.tahap_milestone}` : ''}`
                          : 'Tidak'}
                    </span>
                  </p>
                </article>
              )) : <p className="py-8 text-center text-sm text-slate-400">Belum ada riwayat bimbingan.</p>}
            </div>
          </aside>
        </div>
      )}
    </>
  );
}
