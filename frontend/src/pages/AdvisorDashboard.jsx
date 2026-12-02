import { useEffect, useMemo, useState } from 'react';
import { Activity, Lock, MessageSquare, Search, X } from 'lucide-react';
import { api } from '../api';

const dateLabel = (value) => value ? new Date(value).toLocaleDateString('id-ID') : 'Tidak tersedia';
const initials = (name = '') => name.split(' ').filter(Boolean).slice(0, 2).map((part) => part[0]).join('').toUpperCase() || 'MH';

export default function AdvisorDashboard() {
  const [students, setStudents] = useState([]);
  const [selected, setSelected] = useState(null);
  const [detail, setDetail] = useState(null);
  const [counseling, setCounseling] = useState([]);
  const [counselingOpen, setCounselingOpen] = useState(false);
  const [form, setForm] = useState({ tglKonseling: '', catatan: '', tindakLanjut: '' });
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('SEMUA');
  const [sortOrder, setSortOrder] = useState('DESC');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    api.getAdvisees()
      .then((result) => { if (active) setStudents(result); })
      .catch((err) => { if (active) setError(err.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const visibleStudents = useMemo(() => students
    .filter((student) => {
      const matchesSearch = `${student.nama || ''} ${student.nim || ''}`.toLowerCase().includes(search.toLowerCase());
      const matchesStatus = status === 'SEMUA' || student.status_risiko === status;
      return matchesSearch && matchesStatus;
    })
    .sort((a, b) => sortOrder === 'DESC'
      ? Number(b.skor_total || 0) - Number(a.skor_total || 0)
      : Number(a.skor_total || 0) - Number(b.skor_total || 0)), [students, search, status, sortOrder]);

  const openStudent = async (student) => {
    setSelected(student);
    setCounselingOpen(false);
    setDetail(null);
    setCounseling([]);
    setError('');
    try {
      const [riskData, logs] = await Promise.all([
        api.getStudentRisk(student.nim),
        api.getStudentCounseling(student.nim),
      ]);
      setDetail(riskData);
      setCounseling(logs);
    } catch (err) {
      setError(err.message);
    }
  };

  const saveCounseling = async (event) => {
    event.preventDefault();
    if (!selected || !form.tglKonseling || !form.catatan.trim() || !form.tindakLanjut.trim()) {
      setError('Tanggal, catatan kendala, dan tindak lanjut wajib diisi.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      await api.createCounseling(selected.nim, {
        tglKonseling: form.tglKonseling,
        catatan: form.catatan,
        tindakLanjut: form.tindakLanjut,
      });
      setForm({ tglKonseling: '', catatan: '', tindakLanjut: '' });
      setCounseling(await api.getStudentCounseling(selected.nim));
      setSelected(null);
      setCounselingOpen(false);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <p role="status">Memuat daftar mahasiswa bimbingan...</p>;

  const redCount = students.filter((student) => student.status_risiko === 'MERAH').length;
  const triggerGroups = detail?.latestRisk?.detail_pemicu || {};
  const triggerList = Object.entries(triggerGroups).flatMap(([group, triggers]) => (Array.isArray(triggers) ? triggers.map((trigger) => ({ ...trigger, group })) : []));

  return (
    <div className="space-y-6">
      {error && <p role="alert" className="rounded-xl border border-rose-100 bg-rose-50 px-4 py-3 text-xs text-rose-800">{error}</p>}

      <div id="sec-matriks" className="flex flex-wrap items-end justify-between gap-4 scroll-mt-24">
        <div>
          <p className="text-[11px] font-bold tracking-[0.16em] text-[#C8102E] uppercase mb-1">DASHBOARD DPA & DOSBING TA</p>
          <h1 className="text-2xl sm:text-[28px] font-bold text-slate-900 tracking-tight">Mahasiswa Berisiko</h1>
          <p className="text-sm text-slate-500 mt-0.5">Prioritaskan mahasiswa perwalian berstatus Kuning dan Merah berdasarkan skor risiko tertinggi.</p>
        </div>
        <div className="bg-white border border-slate-200/80 rounded-2xl px-4 py-2.5 text-right shadow-xs">
          <p className="text-[10px] font-bold tracking-wider text-slate-400 uppercase">{students.length} MAHASISWA DITAMPILKAN</p>
          <p className="text-sm font-bold text-slate-800">{students.reduce((total, student) => total + Number(student.jml_konseling || 0), 0)} counseling_log</p>
        </div>
      </div>

      <section className="bg-white rounded-3xl border border-slate-200/80 p-6 sm:p-7 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
          <div><p className="text-[11px] font-bold tracking-wider text-slate-400 uppercase">AT-RISK STUDENT MATRIX</p><h2 className="text-lg font-bold text-slate-900">Matriks prioritas mahasiswa</h2></div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-rose-50 text-[#C8102E] border border-rose-200/70"><span className="w-1.5 h-1.5 rounded-full bg-[#C8102E]" />{redCount} Red Alert</span>
        </div>
        <div className="flex flex-col sm:flex-row gap-3 mb-6">
          <div className="relative flex-1"><Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Cari nama atau NIM..." className="w-full pl-10 pr-4 py-2.5 text-sm border border-slate-200 rounded-xl focus:outline-none focus:border-[#C8102E]" /></div>
          <select value={status} onChange={(event) => setStatus(event.target.value)} className="px-4 py-2.5 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-[#C8102E]">
            <option value="SEMUA">Semua Status</option><option value="MERAH">Merah (Red Alert)</option><option value="KUNING">Kuning (Waspada)</option>
          </select>
          <button type="button" onClick={() => setSortOrder(sortOrder === 'DESC' ? 'ASC' : 'DESC')} className="px-4 py-2.5 text-sm font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl transition cursor-pointer">{sortOrder === 'DESC' ? 'Skor tertinggi' : 'Skor terendah'}</button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead><tr className="border-b border-slate-100 text-[11px] font-bold tracking-wider text-slate-400 uppercase"><th className="pb-3.5 pr-4">MAHASISWA</th><th className="pb-3.5 px-4">ANGKATAN</th><th className="pb-3.5 px-4">SKOR</th><th className="pb-3.5 px-4">STATUS</th><th className="pb-3.5 px-4">PEMICU UTAMA</th><th className="pb-3.5 pl-4 text-right">AKSI</th></tr></thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {visibleStudents.map((student) => {
                const triggers = student.detail_pemicu?.ta || [];
                const mainTrigger = triggers[0]?.pesan || 'Pemicu tersimpan tidak tersedia';
                return (
                  <tr key={`${student.nim}-${student.jenis_bimbingan}`} className="hover:bg-slate-50/70 transition">
                    <td className="py-4 pr-4"><div className="flex items-center gap-3"><div className="w-9 h-9 rounded-full bg-slate-100 text-slate-600 font-bold text-xs flex items-center justify-center shrink-0">{initials(student.nama)}</div><div><p className="font-bold text-slate-900">{student.nama}</p><p className="text-xs text-slate-400">{student.nim}</p></div></div></td>
                    <td className="py-4 px-4 text-slate-600">{student.angkatan ?? 'Tidak tersedia'}</td>
                    <td className="py-4 px-4"><span className="font-extrabold text-[#C8102E]">{student.skor_total ?? '—'}</span><span className="text-xs text-slate-400"> / 100</span></td>
                    <td className="py-4 px-4"><span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ${student.status_risiko === 'MERAH' ? 'bg-rose-50 text-[#C8102E]' : 'bg-amber-50 text-amber-800'}`}><span className={`w-1.5 h-1.5 rounded-full ${student.status_risiko === 'MERAH' ? 'bg-[#C8102E]' : 'bg-amber-500'}`} />{student.status_risiko}</span></td>
                    <td className="py-4 px-4 text-slate-600">{mainTrigger}</td>
                    <td className="py-4 pl-4 text-right"><button type="button" onClick={() => openStudent(student)} className="px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl transition cursor-pointer">Detail trigger</button></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {!visibleStudents.length && <p className="py-5 text-sm text-slate-500">Tidak ada mahasiswa berisiko untuk filter ini.</p>}
        </div>
      </section>

      <section id="sec-konseling" className="bg-white rounded-3xl border border-slate-200/80 p-6 sm:p-7 shadow-xs scroll-mt-24">
        <div className="flex items-center justify-between mb-4">
          <div><p className="text-[11px] font-bold tracking-wider text-slate-400 uppercase">COUNSELING_LOG (APPEND-ONLY)</p><h2 className="text-lg font-bold text-slate-900">Riwayat Tindak Lanjut Konseling</h2></div>
          <span className="text-xs text-slate-400 flex items-center gap-1"><Lock className="w-3.5 h-3.5" />Tidak dapat dihapus</span>
        </div>
        {selected ? (
          counseling.length ? <div className="space-y-3">{counseling.map((log) => <article key={log.konseling_id} className="p-4 rounded-2xl bg-slate-50/80 border border-slate-200/70"><div className="flex flex-wrap items-center justify-between gap-2 mb-1.5"><p className="text-sm font-bold text-slate-900">{selected.nama} <span className="text-xs font-normal text-slate-500">({selected.nim})</span></p><span className="text-xs font-medium text-slate-500">Pertemuan: {dateLabel(log.tgl_konseling)}</span></div><p className="text-xs text-slate-600"><span className="font-semibold">Kendala:</span> {log.catatan}</p><p className="text-xs text-slate-700 mt-1"><span className="font-semibold text-[#C8102E]">Rekomendasi:</span> {log.tindak_lanjut}</p></article>)}</div>
            : <p className="text-sm text-slate-500">Belum ada riwayat konseling pada mahasiswa yang dipilih.</p>
        ) : <p className="text-sm text-slate-500">Pilih Detail trigger pada mahasiswa untuk melihat riwayat konseling yang tersimpan.</p>}
      </section>

      {selected && (
        <div className="fixed inset-0 z-40 flex justify-end bg-slate-900/30 backdrop-blur-[1px]">
          <aside className="w-full max-w-md bg-white h-full shadow-2xl p-6 sm:p-7 flex flex-col justify-between overflow-y-auto">
            <div>
              <div className="flex items-start justify-between gap-3 pb-5 border-b border-slate-100">
                <div><p className="text-[11px] font-bold tracking-wider text-slate-400 uppercase">DETAIL TRIGGER RISIKO</p><h2 className="text-xl font-bold text-slate-900 mt-0.5">{selected.nama}</h2><p className="text-xs text-slate-500 mt-0.5">{selected.nim} • Angkatan {selected.angkatan ?? 'Tidak tersedia'}</p></div>
                <button onClick={() => setSelected(null)} className="p-2 text-slate-400 hover:text-slate-700 rounded-xl hover:bg-slate-100"><X className="w-5 h-5" /></button>
              </div>
              <div className="my-5 p-4 rounded-2xl bg-slate-50 border border-slate-200/70 flex items-center justify-between">
                <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold ${selected.status_risiko === 'MERAH' ? 'bg-rose-100 text-[#C8102E]' : 'bg-amber-100 text-amber-800'}`}><span className={`w-2 h-2 rounded-full ${selected.status_risiko === 'MERAH' ? 'bg-[#C8102E]' : 'bg-amber-500'}`} />Status {selected.status_risiko}</span>
                <div><span className="text-2xl font-extrabold text-[#C8102E]">{selected.skor_total ?? '—'}</span><span className="text-xs text-slate-400">/100</span></div>
              </div>
              {detail ? (
                <div className="space-y-3">
                  {triggerList.length ? triggerList.map((trigger, index) => <article key={`${trigger.group}-${trigger.kode}-${index}`} className="p-4 rounded-2xl border border-slate-200/80 flex items-start gap-3.5"><div className="w-9 h-9 rounded-xl bg-rose-50 text-[#C8102E] flex items-center justify-center shrink-0"><Activity className="w-4 h-4" /></div><div><p className="text-[11px] font-medium text-slate-400">{trigger.group}</p><p className="text-sm font-bold text-slate-900">{trigger.pesan}</p></div></article>)
                    : <p className="text-sm text-slate-500">Tidak ada pemicu risiko tersimpan.</p>}
                </div>
              ) : <p role="status" className="text-sm text-slate-500">Memuat detail mahasiswa...</p>}
            </div>
            <button type="button" onClick={() => setCounselingOpen(true)} className="mt-6 w-full py-3.5 px-4 bg-[#C8102E] hover:bg-[#A50D26] text-white text-sm font-semibold rounded-xl flex items-center justify-center gap-2 transition"><MessageSquare className="w-4 h-4" /><span>Catat hasil konseling</span></button>
          </aside>
        </div>
      )}

      {selected && counselingOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-[1px]">
          <div className="w-full max-w-lg bg-white rounded-3xl shadow-2xl p-6 sm:p-8">
            <div className="flex items-start justify-between gap-3 mb-5">
              <div><p className="text-[11px] font-bold tracking-wider text-slate-400 uppercase">COUNSELING FORM</p><h2 className="text-xl font-bold text-slate-900 mt-0.5">Catat konseling akademik</h2><p className="text-xs text-slate-500 mt-0.5">{selected.nama} • {selected.nim}</p></div>
              <button onClick={() => setCounselingOpen(false)} className="p-2 text-slate-400 hover:text-slate-700 rounded-xl hover:bg-slate-100"><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={saveCounseling} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="block text-xs font-semibold text-slate-700">Tanggal pertemuan<input required type="date" value={form.tglKonseling} onChange={(event) => setForm({ ...form, tglKonseling: event.target.value })} className="mt-1.5 w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl focus:outline-none focus:border-[#C8102E]" /></label>
                <label className="block text-xs font-semibold text-slate-700">Target evaluasi<input disabled placeholder="Tidak tersedia pada database" className="mt-1.5 w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl bg-slate-50" /></label>
              </div>
              <label className="block text-xs font-semibold text-slate-700">Catatan kendala<textarea required rows="3" value={form.catatan} onChange={(event) => setForm({ ...form, catatan: event.target.value })} placeholder="Tuliskan kendala utama mahasiswa..." className="mt-1.5 w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl focus:outline-none focus:border-[#C8102E]" /></label>
              <label className="block text-xs font-semibold text-slate-700">Rekomendasi tindak lanjut<textarea required rows="3" value={form.tindakLanjut} onChange={(event) => setForm({ ...form, tindakLanjut: event.target.value })} placeholder="Tuliskan rekomendasi hasil konseling..." className="mt-1.5 w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl focus:outline-none focus:border-[#C8102E]" /></label>
              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button type="button" onClick={() => setCounselingOpen(false)} className="px-4 py-2.5 text-xs font-semibold text-slate-600 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl">Batal</button>
                <button type="submit" disabled={saving} className="px-5 py-2.5 text-xs font-semibold text-white bg-[#C8102E] hover:bg-[#A50D26] rounded-xl disabled:opacity-50">{saving ? 'Menyimpan...' : 'Simpan ke counseling_log'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
