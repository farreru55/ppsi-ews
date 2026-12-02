import { useEffect, useMemo, useState } from 'react';
import { Clock, Download, X } from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { api } from '../api';

const colors = { HIJAU: '#10B981', KUNING: '#F59E0B', MERAH: '#DC2626' };
const number = (value) => value == null ? null : Number(value);
const dateLabel = (value) => value ? new Date(value).toLocaleString('id-ID') : 'Tidak tersedia';

export default function ProgramDashboard() {
  const [analytics, setAnalytics] = useState(null);
  const [escalations, setEscalations] = useState([]);
  const [selected, setSelected] = useState(null);
  const [report, setReport] = useState(null);
  const [note, setNote] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const load = async () => {
    try {
      const [analyticsData, escalationData] = await Promise.all([
        api.getKtwAnalytics(),
        api.getEscalations(),
      ]);
      setError('');
      setAnalytics(analyticsData);
      setEscalations(escalationData);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    Promise.all([api.getKtwAnalytics(), api.getEscalations()])
      .then(([analyticsData, escalationData]) => {
        if (!active) return;
        setAnalytics(analyticsData);
        setEscalations(escalationData);
      })
      .catch((err) => { if (active) setError(err.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const totals = useMemo(() => {
    const records = analytics?.prodiList || [];
    return {
      total: records.reduce((sum, record) => sum + (number(record.total_mahasiswa_aktif) || 0), 0),
      HIJAU: records.reduce((sum, record) => sum + (number(record.total_hijau) || 0), 0),
      KUNING: records.reduce((sum, record) => sum + (number(record.total_kuning) || 0), 0),
      MERAH: records.reduce((sum, record) => sum + (number(record.total_merah) || 0), 0),
    };
  }, [analytics]);

  const distribution = ['HIJAU', 'KUNING', 'MERAH'].map((status) => ({
    name: status,
    count: totals[status],
    value: totals.total ? Number((totals[status] / totals.total * 100).toFixed(1)) : 0,
    color: colors[status],
  }));
  const trends = analytics?.trends || [];
  const bottlenecks = analytics?.bottlenecks || [];
  const unresolved = escalations.filter((item) => item.status_respons !== 'DIRESPONS');

  const followUp = async (event) => {
    event.preventDefault();
    if (!selected) return;
    setSaving(true);
    setError('');
    try {
      await api.updateEscalation(selected.esc_id, {
        statusRespons: 'DIRESPONS',
        catatanTindakLanjut: note,
      });
      setSelected(null);
      setNote('');
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const loadReport = async () => {
    setError('');
    try {
      setReport(await api.getReport('pdf'));
    } catch (err) {
      setError(err.message);
    }
  };

  if (loading) return <p role="status">Memuat analitik program studi...</p>;

  return (
    <div className="space-y-6">
      {error && <p role="alert" className="rounded-xl border border-rose-100 bg-rose-50 px-4 py-3 text-xs text-rose-800">{error}</p>}

      <div id="sec-health" className="flex flex-wrap items-end justify-between gap-4 scroll-mt-24">
        <div>
          <p className="text-[11px] font-bold tracking-[0.16em] text-[#C8102E] uppercase mb-1">EXECUTIVE DASHBOARD</p>
          <h1 className="text-2xl sm:text-[28px] font-bold text-slate-900 tracking-tight">Distribusi Risiko Mahasiswa</h1>
          <p className="text-sm text-slate-500 mt-0.5">Ringkasan status risiko, milestone, dan eskalasi dari data yang tersimpan.</p>
        </div>
        <div className="flex items-center gap-2.5">
          <button type="button" onClick={loadReport} className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl shadow-2xs transition cursor-pointer"><Download className="w-3.5 h-3.5" />Lihat Laporan</button>
          <span className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-600 bg-white border border-slate-200/80 rounded-xl"><Clock className="w-3.5 h-3.5 text-slate-400" />Diperbarui {dateLabel(analytics?.timestamp)}</span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <section className="bg-white rounded-3xl border border-slate-200/80 p-6 shadow-xs flex flex-col justify-between">
          <div><p className="text-[11px] font-bold tracking-wider text-slate-400 uppercase">RISIKO RENDAH</p><h2 className="text-base font-bold text-slate-900">Proporsi status HIJAU</h2></div>
          <div className="my-4 flex flex-col items-center justify-center relative h-40">
            {totals.total > 0 ? <ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={[{ name: 'HIJAU', value: distribution[0].value }, { name: 'Lainnya', value: Math.max(100 - distribution[0].value, 0) }]} cx="50%" cy="50%" innerRadius={54} outerRadius={68} startAngle={90} endAngle={-270} dataKey="value" stroke="none"><Cell fill={colors.HIJAU} /><Cell fill="#E2E8F0" /></Pie></PieChart></ResponsiveContainer> : <div className="h-[136px] w-[136px] rounded-full border-[14px] border-slate-100" />}
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center"><span className="text-2xl font-extrabold text-slate-900">{totals.total ? `${distribution[0].value}%` : '—'}</span><span className="text-[11px] text-slate-400">Status HIJAU</span><span className="text-[11px] font-semibold text-slate-500">{totals.total ? `${totals.HIJAU} dari ${totals.total}` : 'Data belum tersedia'}</span></div>
          </div>
          <p className="text-xs text-center text-slate-500">Indikator risiko, bukan metrik kelulusan tepat waktu.</p>
        </section>

        <section className="bg-white rounded-3xl border border-slate-200/80 p-6 shadow-xs flex flex-col justify-between">
          <div><p className="text-[11px] font-bold tracking-wider text-slate-400 uppercase">SEBARAN STATUS</p><h2 className="text-base font-bold text-slate-900">{totals.total || '—'} mahasiswa aktif</h2></div>
          <div className="my-4 flex items-center justify-between gap-4">
            <div className="w-36 h-36 shrink-0">
              {totals.total > 0 ? <ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={distribution} cx="50%" cy="50%" innerRadius={42} outerRadius={62} dataKey="count" stroke="none">{distribution.map((item) => <Cell key={item.name} fill={item.color} />)}</Pie><Tooltip /></PieChart></ResponsiveContainer> : <div className="m-4 h-28 w-28 rounded-full border-[14px] border-slate-100" />}
            </div>
            <div className="flex-1 space-y-3">
              {distribution.map((item) => <div key={item.name} className="flex items-center justify-between text-xs"><span className="flex items-center gap-2 text-slate-600 font-medium"><span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: item.color }} />{item.name}</span><span className="font-bold text-slate-900">{item.count} · {totals.total ? `${item.value}%` : '—'}</span></div>)}
            </div>
          </div>
          <p className="text-[11px] text-slate-400">Dihitung dari status risiko terbaru yang tersedia.</p>
        </section>

        <section className="bg-white rounded-3xl border border-slate-200/80 p-6 shadow-xs flex flex-col justify-between">
          <div className="flex items-start justify-between"><div><p className="text-[11px] font-bold tracking-wider text-slate-400 uppercase">TREN PEMINDAIAN</p><h2 className="text-base font-bold text-slate-900">Proporsi risiko rendah</h2></div><span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-600">{trends.length ? `${trends.length} semester` : 'Data belum tersedia'}</span></div>
          <div className="h-44 mt-4">
            {trends.length ? <ResponsiveContainer width="100%" height="100%"><AreaChart data={trends} margin={{ top: 10, right: 8, left: -24, bottom: 0 }}><defs><linearGradient id="riskTrendGradient" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#DC2626" stopOpacity={0.22} /><stop offset="95%" stopColor="#DC2626" stopOpacity={0} /></linearGradient></defs><CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F5F9" /><XAxis dataKey="semester" tick={{ fontSize: 10, fill: '#94A3B8' }} axisLine={false} tickLine={false} /><YAxis domain={[0, 100]} tick={{ fontSize: 10, fill: '#94A3B8' }} axisLine={false} tickLine={false} /><Tooltip formatter={(value) => [`${value}%`, 'Status HIJAU']} /><Area type="monotone" dataKey="rasio_risiko_rendah" stroke="#DC2626" strokeWidth={2.5} fill="url(#riskTrendGradient)" /></AreaChart></ResponsiveContainer> : <div className="flex h-full items-center justify-center text-xs text-slate-400">Belum ada riwayat pemindaian lintas semester.</div>}
          </div>
        </section>
      </div>

      {report && <details open className="bg-white rounded-2xl border border-slate-200/80 p-5"><summary className="cursor-pointer text-sm font-bold text-slate-800">Ringkasan laporan dari backend</summary><p className="mt-2 text-xs text-slate-500">Endpoint menghasilkan JSON; file PDF belum dibuat.</p><pre className="mt-3 max-h-80 overflow-auto whitespace-pre-wrap text-xs">{JSON.stringify(report.summary, null, 2)}</pre></details>}

      <section id="sec-bottleneck" className="bg-white rounded-3xl border border-slate-200/80 p-6 sm:p-7 shadow-xs scroll-mt-24">
        <div className="flex items-center justify-between mb-5"><div><p className="text-[11px] font-bold tracking-wider text-slate-400 uppercase">TA BOTTLENECK ANALYTICS</p><h2 className="text-lg font-bold text-slate-900">Pemetaan titik kemacetan utama</h2></div><span className="text-xs text-slate-400">Jumlah mahasiswa</span></div>
        <div className="space-y-4">
          {bottlenecks.map((item, index) => {
            const max = Math.max(...bottlenecks.map((row) => Number(row.jumlah_mahasiswa) || 0), 1);
            return <article key={item.tahap} className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-5 p-3.5 rounded-2xl border border-slate-100 hover:bg-slate-50/70 transition"><div className="flex items-center gap-3 sm:w-64 shrink-0"><span className="w-7 h-7 rounded-lg bg-slate-100 text-slate-600 text-xs font-bold flex items-center justify-center">{index + 1}</span><div><p className="text-sm font-bold text-slate-800">{item.tahap}</p><p className="text-[11px] text-slate-400">Rata-rata {item.rata_rata_durasi_hari ?? 'Tidak tersedia'} hari</p></div></div><div className="flex-1 flex items-center gap-4"><div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden"><div className="h-full bg-[#DC2626] rounded-full" style={{ width: `${(Number(item.jumlah_mahasiswa) / max) * 100}%` }} /></div><span className="w-8 text-right text-sm font-extrabold text-slate-900">{item.jumlah_mahasiswa}</span></div></article>;
          })}
          {!bottlenecks.length && <p className="text-sm text-slate-500">Belum ada milestone tersimpan di database.</p>}
        </div>
      </section>

      <section id="sec-eskalasi" className="bg-white rounded-3xl border border-slate-200/80 p-6 sm:p-7 shadow-xs scroll-mt-24">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-5"><div><p className="text-[11px] font-bold tracking-wider text-slate-400 uppercase">ESCALATION QUEUE</p><h2 className="text-lg font-bold text-slate-900">Antrean eskalasi</h2></div><span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-rose-50 text-[#C8102E]"><span className="w-1.5 h-1.5 rounded-full bg-[#C8102E]" />{unresolved.length} belum ditindaklanjuti</span></div>
        <div className="space-y-3">
          {escalations.map((item) => {
            const resolved = item.status_respons === 'DIRESPONS';
            return <article key={item.esc_id} className="p-4 rounded-2xl border border-slate-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-4"><div className="flex items-center gap-4"><div className="w-12 h-12 rounded-2xl bg-rose-50 text-[#C8102E] flex flex-col items-center justify-center shrink-0"><span className="text-sm font-extrabold leading-none">{item.hari_eskalasi ?? '—'}</span><span className="text-[10px] font-medium mt-0.5">hari</span></div><div><p className="text-sm font-bold text-slate-900">{item.nama || 'Mahasiswa'} · {item.nim}</p><p className="text-xs text-slate-600">{item.pemicu || item.keterangan || 'Pemicu tidak tersedia'}</p><p className="text-[11px] text-slate-400 mt-0.5">{resolved ? `Keputusan Prodi: ${item.catatan_tindak_lanjut || item.catatan || 'Tercatat'}` : item.keterangan}</p></div></div><div className="flex items-center gap-3 self-end sm:self-center"><span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-rose-50 text-[#C8102E]"><span className="w-1.5 h-1.5 rounded-full bg-[#C8102E]" />{item.status_risiko || 'Eskalasi'}</span>{resolved ? <span className="px-3.5 py-2 text-xs font-semibold text-emerald-700 bg-emerald-50 rounded-xl">Ditindaklanjuti</span> : <button type="button" onClick={() => setSelected(item)} className="px-4 py-2 text-xs font-semibold text-white bg-[#C8102E] hover:bg-[#A50D26] rounded-xl transition cursor-pointer">Tindak lanjuti</button>}</div></article>;
          })}
          {!escalations.length && <p className="text-sm text-slate-500">Belum ada data eskalasi di database.</p>}
        </div>
      </section>

      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-[1px]">
          <div className="w-full max-w-md bg-white rounded-3xl shadow-2xl p-6 sm:p-7">
            <div className="flex items-start justify-between gap-3 mb-4"><div><p className="text-[11px] font-bold tracking-wider text-[#C8102E] uppercase">KEPUTUSAN ESKALASI PRODI</p><h2 className="text-lg font-bold text-slate-900 mt-0.5">{selected.nama || selected.nim}</h2><p className="text-xs text-slate-500">{selected.pemicu || selected.keterangan}</p></div><button onClick={() => setSelected(null)} className="p-1.5 text-slate-400 hover:text-slate-700 rounded-xl"><X className="w-5 h-5" /></button></div>
            <form onSubmit={followUp} className="space-y-4">
              <label className="block text-xs font-semibold text-slate-700">Tindakan / Kebijakan Khusus Kaprodi<textarea required rows="3" value={note} onChange={(event) => setNote(event.target.value)} placeholder="Catatan tindak lanjut" className="mt-1.5 w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl focus:outline-none focus:border-[#C8102E]" /></label>
              <div className="flex justify-end gap-2"><button type="button" onClick={() => setSelected(null)} className="px-4 py-2 text-xs font-semibold text-slate-600 border border-slate-200 rounded-xl">Batal</button><button type="submit" disabled={saving} className="px-4 py-2 text-xs font-semibold text-white bg-[#C8102E] hover:bg-[#A50D26] rounded-xl cursor-pointer disabled:opacity-50">{saving ? 'Menyimpan...' : 'Simpan Keputusan'}</button></div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
