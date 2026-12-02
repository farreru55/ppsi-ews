import { useEffect, useState } from 'react';
import { Check, Clock, Lock } from 'lucide-react';
import {
  PolarAngleAxis,
  RadialBar,
  RadialBarChart,
  ResponsiveContainer,
} from 'recharts';
import { api } from '../api';

const formatDate = (value) => value ? new Date(value).toLocaleDateString('id-ID') : 'Tidak tersedia';
const scoreColor = (score) => score == null ? '#94A3B8' : score >= 70 ? '#DC2626' : score >= 40 ? '#F59E0B' : '#10B981';
const scoreLabel = (score) => score == null ? 'Belum tersedia' : score >= 70 ? 'Risiko tinggi' : score >= 40 ? 'Perlu perhatian' : 'Aman';
const stageDuration = (stage) => {
  if (!stage?.tgl_mulai) return 'Tidak tersedia';
  const end = stage.tgl_selesai ? new Date(stage.tgl_selesai) : new Date();
  const days = Math.max(0, Math.floor((end.getTime() - new Date(stage.tgl_mulai).getTime()) / 86400000));
  return `${days} hari`;
};

export default function StudentDashboard() {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [savingPlan, setSavingPlan] = useState(null);
  const [selectedMilestoneId, setSelectedMilestoneId] = useState(null);

  const load = async () => {
    try {
      const result = await api.getMyRisk();
      setError('');
      setData(result);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    api.getMyRisk()
      .then((result) => { if (active) setData(result); })
      .catch((err) => { if (active) setError(err.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const updatePlan = async (plan) => {
    setSavingPlan(plan.plan_id);
    setError('');
    try {
      await api.updateActionPlan(plan.plan_id, plan.status === 'SELESAI' ? 'BELUM' : 'SELESAI');
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setSavingPlan(null);
    }
  };

  if (loading) return <p role="status">Memuat data mahasiswa...</p>;

  const risk = data?.latestRisk;
  const detail = risk?.detail_pemicu || {};
  const pillars = [
    { id: 'ta', name: 'Progres Tugas Akhir', score: risk?.skor_ta, triggers: detail.ta },
    { id: 'akademik', name: 'Akademik', score: risk?.skor_akademik, triggers: detail.akademik },
    { id: 'nonakademik', name: 'SSKM', score: risk?.skor_nonakademik, triggers: detail.nonAkademik },
    { id: 'keuangan', name: 'Keuangan', score: risk?.skor_keuangan, triggers: detail.keuangan },
  ];
  const milestones = data?.milestone?.milestones || [];
  const selectedMilestone = milestones.find((item) => item.milestone_id === selectedMilestoneId) || milestones[0];
  const plans = data?.actionPlans || [];
  const completedPlans = plans.filter((item) => item.status === 'SELESAI').length;
  const history = data?.history || [];
  const scoreChange = history.length > 1
    ? Number(history.at(-1).skor_total) - Number(history.at(-2).skor_total)
    : null;
  const checklist = data?.academic?.checklistYudisium || {};
  const checklistItems = Object.entries(checklist).filter(([key]) => key !== 'statusKelayakan');
  const score = risk?.skor_total == null ? null : Number(risk.skor_total);
  const status = risk?.status;
  const statusClass = status === 'MERAH'
    ? 'bg-rose-100 text-rose-800'
    : status === 'HIJAU'
      ? 'bg-emerald-100 text-emerald-800'
      : 'bg-amber-100 text-amber-800';

  return (
    <div className="space-y-6">
      {error && <p role="alert" className="rounded-xl border border-rose-100 bg-rose-50 px-4 py-3 text-xs text-rose-800">{error}</p>}

      <div id="sec-status" className="scroll-mt-24">
        <p className="text-[11px] font-bold tracking-[0.16em] text-[#C8102E] uppercase mb-1">DASHBOARD MAHASISWA</p>
        <h1 className="text-2xl sm:text-[28px] font-bold text-slate-900 tracking-tight">Status Kelulusan Saya</h1>
        <p className="text-sm text-slate-500 mt-0.5">Pantau risiko, progres Tugas Akhir, dan rekomendasi perbaikan dalam satu halaman.</p>
      </div>

      <section className="bg-gradient-to-r from-[#580C16] via-[#8E1322] to-[#B91C2C] rounded-3xl p-6 sm:p-8 text-white shadow-lg shadow-red-900/15 relative overflow-hidden">
        <div className="absolute -right-12 -bottom-16 w-64 h-64 rounded-full bg-white/5 pointer-events-none" />
        <div className="flex flex-col sm:flex-row items-center gap-6 sm:gap-8 relative z-10">
          <div className="w-32 h-32 shrink-0 relative flex items-center justify-center">
            {score == null ? (
              <div className="w-28 h-28 rounded-full border-[10px] border-white/15" />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <RadialBarChart cx="50%" cy="50%" innerRadius="74%" outerRadius="96%" barSize={10} data={[{ name: 'Skor', value: score, fill: '#F59E0B' }]} startAngle={90} endAngle={-270}>
                  <PolarAngleAxis type="number" domain={[0, 100]} angleAxisId={0} tick={false} />
                  <RadialBar background={{ fill: 'rgba(255,255,255,0.16)' }} dataKey="value" cornerRadius={10} />
                </RadialBarChart>
              </ResponsiveContainer>
            )}
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
              <span className="text-3xl font-extrabold leading-none">{score ?? '—'}</span>
              <span className="text-[11px] text-rose-200 mt-1">dari 100</span>
            </div>
          </div>
          <div className="flex-1 text-center sm:text-left">
            <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold mb-3 ${statusClass}`}>
              <span className={`w-2 h-2 rounded-full ${status === 'MERAH' ? 'bg-rose-600' : status === 'HIJAU' ? 'bg-emerald-600' : 'bg-amber-500'}`} />
              {status ? `${status} • ${scoreLabel(score)}` : 'Status risiko belum tersedia'}
            </span>
            <h2 className="text-xl sm:text-2xl font-bold tracking-tight mb-2">
              {status === 'HIJAU' ? 'Progres kelulusanmu berada di jalur aman' : status ? 'Kelulusanmu memerlukan perhatian' : 'Belum ada hasil pemindaian risiko'}
            </h2>
            <p className="text-sm text-rose-100/90 max-w-2xl leading-relaxed">
              {risk?.data_tidak_lengkap ? 'Sebagian data sumber belum lengkap dan ditandai pada ringkasan risiko.' : 'Ringkasan ini menampilkan hasil pemindaian dan data yang tersimpan di database.'}
            </p>
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-4 mt-4 text-xs text-rose-200">
              <span className="flex items-center gap-1.5"><Clock className="w-3.5 h-3.5" />Dipindai {risk?.tgl_hitung ? new Date(risk.tgl_hitung).toLocaleString('id-ID') : 'belum tersedia'}</span>
              {scoreChange != null && <span className={`font-semibold ${scoreChange < 0 ? 'text-emerald-200' : 'text-amber-200'}`}>{scoreChange > 0 ? 'Naik' : scoreChange < 0 ? 'Turun' : 'Tidak berubah'} {Math.abs(scoreChange)} poin dibanding hasil sebelumnya</span>}
            </div>
          </div>
        </div>
      </section>

      {!risk && <section className="bg-white rounded-3xl border border-slate-200/80 p-6 shadow-xs"><p className="text-sm text-slate-500">Belum ada hasil pemindaian risiko untuk akun ini.</p></section>}

      <section id="sec-faktor" className="bg-white rounded-3xl border border-slate-200/80 p-6 sm:p-7 shadow-xs scroll-mt-24">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
          <div><p className="text-[11px] font-bold tracking-wider text-slate-400 uppercase">RISK FACTOR BREAKDOWN</p><h2 className="text-lg font-bold text-slate-900">Sumber risiko pada 4 pilar</h2></div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200/70"><span className="w-1.5 h-1.5 rounded-full bg-amber-500" />Skor total {score ?? 'belum tersedia'}</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {pillars.map((item) => (
            <article key={item.id} className="border border-slate-200/80 rounded-2xl p-4 hover:border-slate-300 transition flex flex-col justify-between">
              <div>
                <div className="flex items-start justify-between gap-2 mb-3"><p className="text-sm font-bold text-slate-800">{item.name}</p><span className="text-2xl font-extrabold text-slate-900">{item.score ?? '—'}</span></div>
                <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden mb-2.5"><div className="h-full rounded-full transition-all duration-500" style={{ width: `${Math.max(Number(item.score) || 0, item.score == null ? 0 : 4)}%`, backgroundColor: scoreColor(item.score) }} /></div>
              </div>
              <div>
                <p className="text-xs font-semibold text-slate-600">{scoreLabel(item.score)}</p>
                {Array.isArray(item.triggers) && item.triggers.length
                  ? <ul className="mt-1 list-disc pl-4 text-[11px] text-slate-400">{item.triggers.map((trigger, index) => <li key={`${trigger.kode}-${index}`}>{trigger.pesan}</li>)}</ul>
                  : <p className="text-[11px] text-slate-400 mt-0.5 leading-snug">{risk ? 'Tidak ada pemicu tersimpan.' : 'Data risiko belum tersedia.'}</p>}
              </div>
            </article>
          ))}
        </div>
      </section>

      <section id="sec-milestone" className="bg-white rounded-3xl border border-slate-200/80 p-6 sm:p-7 shadow-xs scroll-mt-24">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-6">
          <div><p className="text-[11px] font-bold tracking-wider text-slate-400 uppercase">MILESTONE PROGRESS</p><h2 className="text-lg font-bold text-slate-900">Perjalanan Tugas Akhir</h2></div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200/70"><span className="w-1.5 h-1.5 rounded-full bg-amber-500" />{data?.milestone?.bimbingan?.terverifikasi ?? '—'} dari {data?.milestone?.bimbingan?.syaratMinimal ?? 'belum dikonfigurasi'} bimbingan</span>
        </div>
        {milestones.length ? (
          <>
            <div className="overflow-x-auto pb-2">
              <div className="min-w-[600px] relative flex items-start justify-between px-4 pt-2 pb-4">
                <div className="absolute top-7 left-10 right-10 h-[2px] bg-slate-200 z-0" />
                {milestones.map((stage, index) => {
                  const done = stage.status === 'SELESAI';
                  const active = stage.status === 'BERJALAN';
                  const selected = stage.milestone_id === (selectedMilestone?.milestone_id);
                  return (
                    <button key={stage.milestone_id} type="button" onClick={() => setSelectedMilestoneId(stage.milestone_id)} className="relative z-10 flex flex-col items-center group cursor-pointer focus:outline-none">
                      <span className={`w-10 h-10 rounded-full flex items-center justify-center text-xs font-bold transition ${done ? 'bg-[#C8102E] text-white shadow-sm' : active ? 'bg-white border-2 border-[#C8102E] text-[#C8102E] ring-4 ring-rose-100' : 'bg-white border border-slate-200 text-slate-400 group-hover:border-slate-300'} ${selected ? 'scale-110' : ''}`}>{done ? <Check className="w-4 h-4 stroke-[2.5]" /> : index + 1}</span>
                      <span className={`mt-2.5 text-xs font-bold ${done || active ? 'text-slate-900' : 'text-slate-500'}`}>{stage.tahap}</span>
                      <span className="text-[10px] text-slate-400 mt-0.5 capitalize">{stage.status?.toLowerCase() || 'belum tersedia'}</span>
                    </button>
                  );
                })}
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-4">
              <div className="bg-slate-50/90 border border-slate-200/70 rounded-2xl p-4"><p className="text-[10px] font-bold tracking-wider text-slate-400 uppercase mb-1">TAHAP DIPILIH</p><p className="text-sm font-bold text-slate-900">{selectedMilestone?.tahap}</p><p className="text-xs text-slate-500 mt-0.5">Status: {selectedMilestone?.status || 'Tidak tersedia'}</p></div>
              <div className="bg-slate-50/90 border border-slate-200/70 rounded-2xl p-4"><p className="text-[10px] font-bold tracking-wider text-slate-400 uppercase mb-1">DURASI PENGERJAAN</p><p className="text-sm font-bold text-slate-900">{stageDuration(selectedMilestone)}</p><p className="text-xs text-slate-500 mt-0.5">Status evaluasi bimbingan: {data?.milestone?.bimbingan?.isMacet == null ? 'belum tersedia' : data.milestone.bimbingan.isMacet ? 'melewati ambang' : 'belum melewati ambang'}</p></div>
              <div className="bg-slate-50/90 border border-slate-200/70 rounded-2xl p-4"><p className="text-[10px] font-bold tracking-wider text-slate-400 uppercase mb-1">BIMBINGAN TERVERIFIKASI</p><p className="text-sm font-bold text-slate-900">{data?.milestone?.bimbingan?.terverifikasi ?? 'Tidak tersedia'} / {data?.milestone?.bimbingan?.syaratMinimal ?? 'belum dikonfigurasi'}</p><p className="text-xs text-slate-500 mt-0.5">Data berasal dari log bimbingan.</p></div>
            </div>
          </>
        ) : <p className="text-sm text-slate-500">{data?.milestone?.message || 'Belum ada milestone tersimpan di database.'}</p>}
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <section id="sec-action" className="lg:col-span-2 bg-white rounded-3xl border border-slate-200/80 p-6 sm:p-7 shadow-xs scroll-mt-24">
          <div className="flex items-center justify-between gap-2 mb-5"><div><p className="text-[11px] font-bold tracking-wider text-slate-400 uppercase">AI ACADEMIC ADVISOR</p><h2 className="text-lg font-bold text-slate-900">Action Plan Perbaikan</h2></div><span className="text-xs font-bold text-[#C8102E]">{completedPlans} dari {plans.length} selesai</span></div>
          <div className="space-y-3">
            {plans.map((plan) => {
              const done = plan.status === 'SELESAI';
              return (
                <article key={plan.plan_id} className={`rounded-2xl border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition ${done ? 'bg-emerald-50/60 border-emerald-200/80' : 'bg-white border-slate-200/80 hover:border-slate-300'}`}>
                  <div className="flex items-start gap-3.5"><span className={`mt-0.5 w-5 h-5 rounded-md flex items-center justify-center border shrink-0 ${done ? 'bg-emerald-600 border-emerald-600 text-white' : 'bg-white border-slate-300'}`}>{done && <Check className="w-3.5 h-3.5 stroke-[3]" />}</span><div><p className={`text-sm font-bold ${done ? 'text-emerald-950' : 'text-slate-900'}`}>{plan.deskripsi}</p><p className="text-xs mt-0.5 text-slate-500">Target {formatDate(plan.tgl_target)}</p></div></div>
                  <div className="flex items-center gap-2.5 self-end sm:self-center shrink-0"><span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold ${done ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-50 text-amber-800'}`}><span className={`w-1.5 h-1.5 rounded-full ${done ? 'bg-emerald-600' : 'bg-amber-500'}`} />{done ? 'Selesai' : plan.status || 'Belum selesai'}</span><button type="button" disabled={savingPlan === plan.plan_id} onClick={() => updatePlan(plan)} className="px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl transition cursor-pointer disabled:opacity-50">{savingPlan === plan.plan_id ? 'Menyimpan...' : done ? 'Batalkan' : 'Update status'}</button></div>
                </article>
              );
            })}
            {!plans.length && <p className="text-sm text-slate-500">Belum ada action plan di database.</p>}
          </div>
        </section>
        <section className="bg-white rounded-3xl border border-slate-200/80 p-6 shadow-xs flex flex-col justify-between">
          <div>
            <p className="text-[11px] font-bold tracking-wider text-slate-400 uppercase">VALIDASI YUDISIUM</p>
            <h2 className="text-lg font-bold text-slate-900 mb-4">Prasyarat Kelulusan</h2>
            <div className="space-y-3">
              {checklistItems.map(([key, item]) => (
                <div key={key} className="flex items-start gap-3 p-3 rounded-xl bg-slate-50/80 border border-slate-100">
                  <span className={`mt-0.5 w-5 h-5 rounded-full flex items-center justify-center shrink-0 ${item.terpenuhi ? 'bg-emerald-100 text-emerald-700' : item.terpenuhi === false ? 'bg-amber-100 text-amber-700' : 'bg-slate-100 text-slate-500'}`}>{item.terpenuhi ? <Check className="w-3 h-3 stroke-[2.5]" /> : <Clock className="w-3 h-3" />}</span>
                  <div><p className="text-xs font-bold text-slate-800">{key}</p><p className="text-[11px] text-slate-500 mt-0.5">{item.keterangan}</p></div>
                </div>
              ))}
              {!checklistItems.length && <p className="text-xs text-slate-500">Data prasyarat yudisium belum tersedia.</p>}
            </div>
          </div>
          <div className="mt-5 pt-4 border-t border-slate-100 text-[11px] text-slate-400 flex items-center gap-1.5"><Lock className="w-3.5 h-3.5 shrink-0" /><span>Nominal keuangan tidak ditampilkan.</span></div>
        </section>
      </div>

    </div>
  );
}
