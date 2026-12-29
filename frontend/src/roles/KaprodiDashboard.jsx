import React, { useState } from 'react';
import {
  ShieldCheck, TrendingUp, BookOpen, CheckCircle2, LogOut, Search, Bell,
  Eye, EyeOff, ArrowRight, Clock, AlertTriangle, Users, FileText, Sliders,
  Activity, ChevronRight, Check, X, MessageSquare, Download, RefreshCw, Lock,
  Calendar, Award, CreditCard, GraduationCap, Play
} from 'lucide-react';
import {
  ResponsiveContainer, PieChart, Pie, Cell, AreaChart, Area, XAxis, YAxis,
  Tooltip, CartesianGrid, RadialBarChart, RadialBar, PolarAngleAxis
} from 'recharts';
import { api } from '../api';

export default function KaprodiDashboard({
  statusDistribution,
  ktwTrend,
  ktwSummary,
  escalationMThreshold,
  analyticsUpdatedAt,
  taBottlenecks,
  escalations,
  setEscalationModalItem,
  setEscalationNote,
  showToastMessage,
}) {
  const [isExportingReport, setIsExportingReport] = useState(false);
  const activeStudentCount = Number(ktwSummary?.total || 0);
  const ktwRate = Number(ktwSummary?.rasioKtw || 0);
  const formattedKtwRate = ktwRate.toLocaleString('id-ID', { maximumFractionDigits: 1 });
  const previousTrend = ktwTrend.length > 1 ? ktwTrend[ktwTrend.length - 2] : null;
  const latestTrend = ktwTrend.length > 0 ? ktwTrend[ktwTrend.length - 1] : null;
  const trendChange = previousTrend && latestTrend
    ? Number(latestTrend.ktw) - Number(previousTrend.ktw)
    : null;
  const trendLabel = trendChange === null
    ? 'Data belum cukup'
    : Math.abs(trendChange) < 0.05
      ? 'Stabil'
      : trendChange > 0
        ? 'Tren naik'
        : 'Tren turun';
  const updatedAtLabel = analyticsUpdatedAt
    ? `Diperbarui ${new Date(analyticsUpdatedAt).toLocaleString('id-ID')}`
    : 'Data belum tersedia';
  const escalationThresholdLabel = escalationMThreshold == null
    ? 'Kasus Red Alert melewati ambang eskalasi'
    : `Kasus Red Alert melewati M = ${escalationMThreshold} hari`;

  const handleExportReport = async () => {
    setIsExportingReport(true);
    try {
      const file = await api.downloadKtwReport();
      const url = URL.createObjectURL(file);
      const link = document.createElement('a');
      link.href = url;
      const now = new Date();
      const localDate = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
      link.download = `laporan-ktw-${localDate}.pdf`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      showToastMessage('Laporan KTW berhasil diunduh.');
    } catch (error) {
      showToastMessage(error.message || 'Gagal mengekspor laporan KTW.', 'error');
    } finally {
      setIsExportingReport(false);
    }
  };

  return (
    <>
              <div id="sec-health" className="flex flex-wrap items-end justify-between gap-4 scroll-mt-24">
                <div>
                  <p className="text-[11px] font-bold tracking-[0.16em] text-[#C8102E] uppercase mb-1">
                    EXECUTIVE DASHBOARD
                  </p>
                  <h1 className="text-2xl sm:text-[28px] font-bold text-slate-900 tracking-tight">
                    Kesehatan Kelulusan Tepat Waktu
                  </h1>
                  <p className="text-sm text-slate-500 mt-0.5">
                    Pantau kesehatan KTW, titik kemacetan Tugas Akhir, dan kasus kritis yang memerlukan keputusan prodi.
                  </p>
                </div>

                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={handleExportReport}
                    disabled={isExportingReport}
                    className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl shadow-2xs transition cursor-pointer disabled:opacity-50"
                  >
                    <Download className={`w-3.5 h-3.5 ${isExportingReport ? 'animate-pulse' : ''}`} />
                    {isExportingReport ? 'Membuat laporan...' : 'Ekspor Laporan PDF'}
                  </button>
                  <span className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-600 bg-white border border-slate-200/80 rounded-xl">
                    <Clock className="w-3.5 h-3.5 text-slate-400" />
                    {updatedAtLabel}
                  </span>
                </div>
              </div>

              {/* 3 Kartu Analitik Utama */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
                {/* Card 1: Health KTW */}
                <div className="bg-white rounded-3xl border border-slate-200/80 p-6 shadow-xs flex flex-col justify-between">
                  <div>
                    <p className="text-[11px] font-bold tracking-wider text-slate-400 uppercase">HEALTH KTW</p>
                    <h3 className="text-base font-bold text-slate-900">Kelulusan tepat waktu</h3>
                  </div>

                  <div className="my-4 flex flex-col items-center justify-center relative h-40">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={[
                            { name: 'Status hijau', value: ktwRate },
                            { name: 'Lainnya', value: Math.max(0, 100 - ktwRate) }
                          ]}
                          cx="50%"
                          cy="50%"
                          innerRadius={54}
                          outerRadius={68}
                          startAngle={90}
                          endAngle={-270}
                          dataKey="value"
                          stroke="none"
                        >
                          <Cell fill="#DC2626" />
                          <Cell fill="#E2E8F0" />
                        </Pie>
                      </PieChart>
                    </ResponsiveContainer>
                    <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                      <span className="text-2xl font-extrabold text-slate-900">{formattedKtwRate}%</span>
                      <span className="text-[11px] text-slate-400">Status hijau</span>
                    </div>
                  </div>

                  <p className="text-xs text-center text-slate-500">
                    {trendChange === null ? (
                      <span>Belum ada data semester pembanding</span>
                    ) : (
                      <>
                        <span className={`font-bold ${trendChange >= 0 ? 'text-emerald-600' : 'text-[#C8102E]'}`}>
                          {trendChange > 0 ? '+' : ''}{trendChange.toLocaleString('id-ID', { maximumFractionDigits: 1 })} poin
                        </span>{' '}
                        dibanding semester sebelumnya
                      </>
                    )}
                  </p>
                </div>

                {/* Card 2: Sebaran Status */}
                <div className="bg-white rounded-3xl border border-slate-200/80 p-6 shadow-xs flex flex-col justify-between">
                  <div>
                    <p className="text-[11px] font-bold tracking-wider text-slate-400 uppercase">SEBARAN STATUS</p>
                    <h3 className="text-base font-bold text-slate-900">
                      {activeStudentCount.toLocaleString('id-ID')} mahasiswa aktif
                    </h3>
                  </div>

                  <div className="my-4 flex items-center justify-between gap-4">
                    <div className="w-36 h-36 shrink-0">
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={statusDistribution}
                            cx="50%"
                            cy="50%"
                            innerRadius={42}
                            outerRadius={62}
                            dataKey="value"
                            stroke="none"
                          >
                            {statusDistribution.map((entry, idx) => (
                              <Cell key={idx} fill={entry.color} />
                            ))}
                          </Pie>
                          <Tooltip formatter={(val) => `${val}%`} />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>

                    <div className="flex-1 space-y-3">
                      {statusDistribution.map((item) => (
                        <div key={item.name} className="flex items-center justify-between text-xs">
                          <span className="flex items-center gap-2 text-slate-600 font-medium">
                            <span
                              className="w-2.5 h-2.5 rounded-full"
                              style={{ backgroundColor: item.color }}
                            />
                            {item.name.split(' ')[0]}
                          </span>
                          <span className="font-bold text-slate-900">{item.value}%</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <p className="text-[11px] text-slate-400">
                    Konsolidasi otomatis dari 4 pilar EWS prodi
                  </p>
                </div>

                {/* Card 3: Tren Semester */}
                <div className="bg-white rounded-3xl border border-slate-200/80 p-6 shadow-xs flex flex-col justify-between">
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="text-[11px] font-bold tracking-wider text-slate-400 uppercase">TREN SEMESTER</p>
                      <h3 className="text-base font-bold text-slate-900">Performa KTW</h3>
                    </div>
                    <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold ${
                      trendChange === null
                        ? 'bg-slate-100 text-slate-600'
                        : trendChange < 0
                          ? 'bg-rose-50 text-[#C8102E]'
                          : 'bg-emerald-50 text-emerald-700'
                    }`}>
                      <span className={`w-1.5 h-1.5 rounded-full ${
                        trendChange === null
                          ? 'bg-slate-400'
                          : trendChange < 0
                            ? 'bg-[#C8102E]'
                            : 'bg-emerald-500'
                      }`} />
                      {trendLabel}
                    </span>
                  </div>

                  <div className="h-44 mt-4">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={ktwTrend} margin={{ top: 10, right: 8, left: -24, bottom: 0 }}>
                        <defs>
                          <linearGradient id="ktwGrad" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#DC2626" stopOpacity={0.22} />
                            <stop offset="95%" stopColor="#DC2626" stopOpacity={0.0} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F5F9" />
                        <XAxis dataKey="semester" tick={{ fontSize: 10, fill: '#94A3B8' }} axisLine={false} tickLine={false} />
                        <YAxis domain={[0, 100]} tick={{ fontSize: 10, fill: '#94A3B8' }} axisLine={false} tickLine={false} />
                        <Tooltip formatter={(v) => [`${v}%`, 'Rasio KTW']} />
                        <Area
                          type="monotone"
                          dataKey="ktw"
                          stroke="#DC2626"
                          strokeWidth={2.5}
                          fill="url(#ktwGrad)"
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>

              {/* TA Bottleneck Analytics */}
              <section id="sec-bottleneck" className="bg-white rounded-3xl border border-slate-200/80 p-6 sm:p-7 shadow-xs scroll-mt-24">
                <div className="flex items-center justify-between mb-5">
                  <div>
                    <p className="text-[11px] font-bold tracking-wider text-slate-400 uppercase">
                      TA BOTTLENECK ANALYTICS
                    </p>
                    <h3 className="text-lg font-bold text-slate-900">Pemetaan titik kemacetan utama</h3>
                  </div>
                  <span className="text-xs text-slate-400">Jumlah mahasiswa</span>
                </div>

                <div className="space-y-4">
                  {taBottlenecks.map((item) => (
                    <div
                      key={item.id}
                      className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-5 p-3.5 rounded-2xl border border-slate-100 hover:bg-slate-50/70 transition"
                    >
                      <div className="flex items-center gap-3 sm:w-64 shrink-0">
                        <span className="w-7 h-7 rounded-lg bg-slate-100 text-slate-600 text-xs font-bold flex items-center justify-center">
                          {item.id}
                        </span>
                        <div>
                          <p className="text-sm font-bold text-slate-800">{item.tahap}</p>
                          <p className="text-[11px] text-slate-400">{item.ket}</p>
                        </div>
                      </div>

                      <div className="flex-1 flex items-center gap-4">
                        <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-[#DC2626] rounded-full"
                            style={{ width: `${(item.jumlah / item.max) * 100}%` }}
                          />
                        </div>
                        <span className="w-8 text-right text-sm font-extrabold text-slate-900">
                          {item.jumlah}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              {/* Escalation Queue */}
              <section id="sec-eskalasi" className="bg-white rounded-3xl border border-slate-200/80 p-6 sm:p-7 shadow-xs scroll-mt-24">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
                  <div>
                    <p className="text-[11px] font-bold tracking-wider text-slate-400 uppercase">
                      ESCALATION QUEUE
                    </p>
                    <h3 className="text-lg font-bold text-slate-900">
                      {escalationThresholdLabel}
                    </h3>
                  </div>

                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-rose-50 text-[#C8102E]">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#C8102E]" />
                    {escalations.filter((e) => !e.ditindaklanjuti).length} kasus kritis
                  </span>
                </div>

                <div className="space-y-3">
                  {escalations.map((esc) => (
                    <div
                      key={esc.id}
                      className="p-4 rounded-2xl border border-slate-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 rounded-2xl bg-rose-50 text-[#C8102E] flex flex-col items-center justify-center shrink-0">
                          <span className="text-sm font-extrabold leading-none">{esc.hari}</span>
                          <span className="text-[10px] font-medium mt-0.5">hari</span>
                        </div>
                        <div>
                          <p className="text-sm font-bold text-slate-900">{esc.nama}</p>
                          <p className="text-xs text-slate-600">{esc.pemicu}</p>
                          <p className="text-[11px] text-slate-400 mt-0.5">
                            {esc.ditindaklanjuti ? `Keputusan Prodi: ${esc.catatanKaprodi}` : esc.keterangan}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 self-end sm:self-center">
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-rose-50 text-[#C8102E]">
                          <span className="w-1.5 h-1.5 rounded-full bg-[#C8102E]" />
                          Red Alert
                        </span>

                        {esc.ditindaklanjuti ? (
                          <span className="px-3.5 py-2 text-xs font-semibold text-emerald-700 bg-emerald-50 rounded-xl">
                            Ditindaklanjuti
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setEscalationModalItem(esc)}
                            className="px-4 py-2 text-xs font-semibold text-white bg-[#C8102E] hover:bg-[#A50D26] rounded-xl transition cursor-pointer"
                          >
                            Tindak lanjuti
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </section>
    </>
  );
}
