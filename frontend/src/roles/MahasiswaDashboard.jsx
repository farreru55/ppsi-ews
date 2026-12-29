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

export default function MahasiswaDashboard({
  studentData,
  gaugeData,
  selectedMilestoneId,
  setSelectedMilestoneId,
  selectedMilestoneObj,
  completedPlansCount,
  toggleActionPlan,
  showToastMessage,
}) {
  const [isDownloadingReport, setIsDownloadingReport] = useState(false);
  const [isDownloadingKartu, setIsDownloadingKartu] = useState(false);

  const getLocalDateSlug = () => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  };

  const triggerBlobDownload = (blob, filename) => {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const handleDownloadReport = async () => {
    setIsDownloadingReport(true);
    try {
      const file = await api.downloadMyReport();
      triggerBlobDownload(file, `laporan-ews-${studentData.nim || 'mahasiswa'}-${getLocalDateSlug()}.pdf`);
      showToastMessage?.('Laporan status kelulusan & kartu bimbingan berhasil diunduh.');
    } catch (error) {
      showToastMessage?.(error.message || 'Gagal mengunduh laporan EWS.', 'error');
    } finally {
      setIsDownloadingReport(false);
    }
  };

  const handleDownloadKartuBimbingan = async () => {
    setIsDownloadingKartu(true);
    try {
      const file = await api.downloadMyKartuBimbingan();
      triggerBlobDownload(file, `kartu-bimbingan-ta-${studentData.nim || 'mahasiswa'}-${getLocalDateSlug()}.pdf`);
      showToastMessage?.('Kartu Bimbingan Tugas Akhir berhasil diunduh.');
    } catch (error) {
      showToastMessage?.(error.message || 'Gagal mengunduh Kartu Bimbingan.', 'error');
    } finally {
      setIsDownloadingKartu(false);
    }
  };
  const milestones = studentData.milestones || [];
  const activeMilestoneIndex = milestones.findIndex((milestone) => milestone.status === 'AKTIF');
  const lastCompletedMilestoneIndex = milestones.reduce(
    (lastIndex, milestone, index) => milestone.status === 'SELESAI' ? index : lastIndex,
    -1
  );
  const progressMilestoneIndex = activeMilestoneIndex >= 0
    ? activeMilestoneIndex
    : Math.max(lastCompletedMilestoneIndex, 0);
  const milestoneProgress = milestones.length > 1
    ? (progressMilestoneIndex / (milestones.length - 1)) * 100
    : 0;

  return (
    <>
              {/* Header Judul */}
              <div id="sec-status" className="flex flex-wrap items-end justify-between gap-4 scroll-mt-24">
                <div>
                  <p className="text-[11px] font-bold tracking-[0.16em] text-[#C8102E] uppercase mb-1">
                    DASHBOARD MAHASISWA
                  </p>
                  <h1 className="text-2xl sm:text-[28px] font-bold text-slate-900 tracking-tight">
                    Status Kelulusan Saya
                  </h1>
                  <p className="text-sm text-slate-500 mt-0.5">
                    Pantau risiko, progres Tugas Akhir, dan rekomendasi perbaikan dalam satu halaman.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={handleDownloadKartuBimbingan}
                    disabled={isDownloadingKartu}
                    className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl shadow-2xs transition cursor-pointer disabled:opacity-50"
                  >
                    <FileText className={`w-3.5 h-3.5 text-[#C8102E] ${isDownloadingKartu ? 'animate-pulse' : ''}`} />
                    {isDownloadingKartu ? 'Menyiapkan...' : 'Kartu Bimbingan (PDF)'}
                  </button>
                  <button
                    type="button"
                    onClick={handleDownloadReport}
                    disabled={isDownloadingReport}
                    className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#C8102E] hover:bg-[#A50D26] rounded-xl shadow-2xs transition cursor-pointer disabled:opacity-50"
                  >
                    <Download className={`w-3.5 h-3.5 ${isDownloadingReport ? 'animate-pulse' : ''}`} />
                    {isDownloadingReport ? 'Membuat laporan...' : 'Unduh Laporan EWS (PDF)'}
                  </button>
                </div>
              </div>

              {/* Hero Card Status Risiko */}
              <div className="bg-gradient-to-r from-[#580C16] via-[#8E1322] to-[#B91C2C] rounded-3xl p-6 sm:p-8 text-white shadow-lg shadow-red-900/15 relative overflow-hidden">
                <div className="absolute -right-12 -bottom-16 w-64 h-64 rounded-full bg-white/5 pointer-events-none" />
                <div className="flex flex-col sm:flex-row items-center gap-6 sm:gap-8 relative z-10">
                  {/* Radial Gauge Score */}
                  <div className="w-32 h-32 shrink-0 relative flex items-center justify-center">
                    <ResponsiveContainer width="100%" height="100%">
                      <RadialBarChart
                        cx="50%"
                        cy="50%"
                        innerRadius="74%"
                        outerRadius="96%"
                        barSize={10}
                        data={gaugeData}
                        startAngle={90}
                        endAngle={-270}
                      >
                        <PolarAngleAxis type="number" domain={[0, 100]} angleAxisId={0} tick={false} />
                        <RadialBar
                          background={{ fill: 'rgba(255,255,255,0.16)' }}
                          dataKey="value"
                          cornerRadius={10}
                        />
                      </RadialBarChart>
                    </ResponsiveContainer>
                    <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                      <span className="text-3xl font-extrabold leading-none">{studentData.skorTotal}</span>
                      <span className="text-[11px] text-rose-200 mt-1">dari 100</span>
                    </div>
                  </div>

                  {/* Deskripsi Status */}
                  <div className="flex-1 text-center sm:text-left">
                    {(() => {
                      const isUnscanned = studentData.belumDipindai || studentData.status === 'BELUM_DIPINDAI';
                      const badgeCls = isUnscanned
                        ? 'bg-slate-100 text-slate-700'
                        : studentData.status === 'MERAH'
                        ? 'bg-rose-100 text-rose-900'
                        : studentData.status === 'KUNING'
                        ? 'bg-[#FEF3C7] text-[#92400E]'
                        : 'bg-emerald-100 text-emerald-900';
                      const dotCls = isUnscanned
                        ? 'bg-slate-400'
                        : studentData.status === 'MERAH'
                        ? 'bg-[#DC2626]'
                        : studentData.status === 'KUNING'
                        ? 'bg-[#F59E0B]'
                        : 'bg-emerald-500';
                      const badgeLabel = isUnscanned
                        ? 'Belum Dipindai'
                        : studentData.status === 'KUNING'
                        ? 'Risiko Kuning • Waspada'
                        : studentData.status === 'MERAH'
                        ? 'Red Alert • Kritis'
                        : 'Risiko Hijau • Aman';
                      const delta = Number(studentData.perubahanSkor || 0);
                      const deltaLabel = isUnscanned
                        ? 'Menunggu pemindaian pertama'
                        : delta > 0
                        ? `Naik +${delta} poin (Meningkat)`
                        : delta < 0
                        ? `Turun ${Math.abs(delta)} poin (Membaik)`
                        : 'Stabil (0 poin)';
                      const deltaCls = delta > 0 ? 'text-rose-200' : delta < 0 ? 'text-emerald-200' : 'text-amber-200';

                      return (
                        <>
                          <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold mb-3 ${badgeCls}`}>
                            <span className={`w-2 h-2 rounded-full ${dotCls}`} />
                            {badgeLabel}
                          </span>

                          <h2 className="text-xl sm:text-2xl font-bold tracking-tight mb-2">
                            {isUnscanned
                              ? 'Status risiko kelulusanmu belum dipindai'
                              : studentData.status === 'HIJAU'
                              ? 'Progres kelulusanmu berada di jalur aman'
                              : 'Kelulusanmu memerlukan perhatian'}
                          </h2>
                          <p className="text-sm text-rose-100/90 max-w-2xl leading-relaxed">
                            {isUnscanned
                              ? 'Belum ada hasil pemindaian risiko untuk akun ini. Data akan diperbarui setelah pemindaian dijalankan.'
                              : studentData.status === 'HIJAU'
                              ? 'Pertahankan progres akademik, bimbingan TA, SSKM, dan administrasi keuanganmu.'
                              : `Pemicu utama: ${studentData.pemicuUtama || 'Periksa rincian 4 pilar risiko di bawah.'}. Segera tindak lanjuti melalui Action Plan.`}
                          </p>

                          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-4 mt-4 text-xs text-rose-200">
                            <span className="flex items-center gap-1.5">
                              <Clock className="w-3.5 h-3.5" />
                              {isUnscanned ? studentData.terakhirDipindai : `Dipindai ${studentData.terakhirDipindai}`}
                            </span>
                            <span className={`font-semibold ${deltaCls}`}>
                              {deltaLabel}
                            </span>
                          </div>
                        </>
                      );
                    })()}
                  </div>
                </div>
              </div>

              {/* Risk Factor Breakdown (4 Pilar) */}
              <section id="sec-faktor" className="bg-white rounded-3xl border border-slate-200/80 p-6 sm:p-7 shadow-xs scroll-mt-24">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
                  <div>
                    <p className="text-[11px] font-bold tracking-wider text-slate-400 uppercase">
                      RISK FACTOR BREAKDOWN
                    </p>
                    <h3 className="text-lg font-bold text-slate-900">Sumber risiko pada 4 pilar</h3>
                  </div>
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200/70">
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                    Skor total {studentData.skorTotal}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  {studentData.pilar.map((item) => (
                    <div
                      key={item.id}
                      className="border border-slate-200/80 rounded-2xl p-4 hover:border-slate-300 transition flex flex-col justify-between"
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2 mb-3">
                          <div>
                            <p className="text-sm font-bold text-slate-800">{item.nama}</p>
                            <p className="text-[11px] text-slate-400">Bobot {item.bobot}</p>
                          </div>
                          <span className="text-2xl font-extrabold text-slate-900">{item.skor}</span>
                        </div>

                        {/* Progress Bar */}
                        <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden mb-2.5">
                          <div
                            className="h-full rounded-full transition-all duration-500"
                            style={{
                              width: `${Math.max(item.skor, 4)}%`,
                              backgroundColor: item.warna
                            }}
                          />
                        </div>
                      </div>

                      <div>
                        <p className="text-xs font-semibold text-slate-600">{item.level}</p>
                        <p className="text-[11px] text-slate-400 mt-0.5 leading-snug">{item.detail}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              {/* Milestone Progress Bar (6 Tahap TA) */}
              <section id="sec-milestone" className="bg-white rounded-3xl border border-slate-200/80 p-6 sm:p-7 shadow-xs scroll-mt-24">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-6">
                  <div>
                    <p className="text-[11px] font-bold tracking-wider text-slate-400 uppercase">
                      MILESTONE PROGRESS
                    </p>
                    <h3 className="text-lg font-bold text-slate-900">Perjalanan Tugas Akhir</h3>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200/70">
                      <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                      {studentData.bimbinganTerverifikasi} dari {studentData.bimbinganMinimal} bimbingan
                    </span>
                    <button
                      type="button"
                      onClick={handleDownloadKartuBimbingan}
                      disabled={isDownloadingKartu}
                      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold text-[#C8102E] bg-rose-50 hover:bg-rose-100 border border-rose-200/70 transition cursor-pointer disabled:opacity-50"
                    >
                      <Download className="w-3.5 h-3.5" />
                      {isDownloadingKartu ? 'Mengunduh...' : 'Cetak Kartu Bimbingan'}
                    </button>
                  </div>
                </div>

                {/* Stepper Horizontal */}
                <div className="overflow-x-auto pb-2">
                  <div className="min-w-[600px] relative flex items-start justify-between px-4 pt-2 pb-4">
                    {/* Garis penghubung */}
                    <div className="absolute top-7 left-10 right-10 h-[2px] bg-slate-200 z-0">
                      <div
                        className="h-full bg-[#C8102E] transition-all duration-500"
                        style={{ width: `${milestoneProgress}%` }}
                      />
                    </div>

                    {milestones.map((m) => {
                      const isDone = m.status === 'SELESAI';
                      const isActive = m.status === 'AKTIF';
                      const isSelected = m.id === selectedMilestoneId;

                      return (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => setSelectedMilestoneId(m.id)}
                          className="relative z-10 flex flex-col items-center group cursor-pointer focus:outline-none"
                        >
                          <div
                            className={`w-10 h-10 rounded-full flex items-center justify-center text-xs font-bold transition ${
                              isDone
                                ? 'bg-[#C8102E] text-white shadow-sm'
                                : isActive
                                ? 'bg-white border-2 border-[#C8102E] text-[#C8102E] ring-4 ring-rose-100'
                                : 'bg-white border border-slate-200 text-slate-400 group-hover:border-slate-300'
                            } ${isSelected ? 'scale-110' : ''}`}
                          >
                            {isDone ? <Check className="w-4 h-4 stroke-[2.5]" /> : m.id}
                          </div>
                          <span
                            className={`mt-2.5 text-xs font-bold ${
                              isDone || isActive ? 'text-slate-900' : 'text-slate-500'
                            }`}
                          >
                            {m.tahap}
                          </span>
                          <span className="text-[10px] text-slate-400 mt-0.5 capitalize">
                            {m.status.toLowerCase()}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Detail Tahap Terpilih */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-4">
                  <div className="bg-slate-50/90 border border-slate-200/70 rounded-2xl p-4">
                    <p className="text-[10px] font-bold tracking-wider text-slate-400 uppercase mb-1">
                      TAHAP DIPILIH
                    </p>
                    <p className="text-sm font-bold text-slate-900">{selectedMilestoneObj.tahap}</p>
                    <p className="text-xs text-slate-500 mt-0.5">{selectedMilestoneObj.keterangan}</p>
                  </div>
                  <div className="bg-slate-50/90 border border-slate-200/70 rounded-2xl p-4">
                    <p className="text-[10px] font-bold tracking-wider text-slate-400 uppercase mb-1">
                      DURASI PENGERJAAN
                    </p>
                    <p className="text-sm font-bold text-slate-900">{selectedMilestoneObj.durasi}</p>
                    <p className="text-xs text-slate-500 mt-0.5">Batas peringatan macet: &gt; 30 hari</p>
                  </div>
                  <div className="bg-slate-50/90 border border-slate-200/70 rounded-2xl p-4">
                    <p className="text-[10px] font-bold tracking-wider text-slate-400 uppercase mb-1">
                      BIMBINGAN TERVERIFIKASI
                    </p>
                    <p className="text-sm font-bold text-slate-900">
                      {studentData.bimbinganTerverifikasi} / minimal {studentData.bimbinganMinimal} sesi
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5">Syarat wajib daftar ujian TA (BRL-05)</p>
                  </div>
                </div>
              </section>

              {/* Action Plan Perbaikan (AI Academic Advisor) & Validasi Yudisium */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <section
                  id="sec-action"
                  className="lg:col-span-2 bg-white rounded-3xl border border-slate-200/80 p-6 sm:p-7 shadow-xs scroll-mt-24"
                >
                  <div className="flex items-center justify-between gap-2 mb-5">
                    <div>
                      <p className="text-[11px] font-bold tracking-wider text-slate-400 uppercase">
                        AI ACADEMIC ADVISOR
                      </p>
                      <h3 className="text-lg font-bold text-slate-900">Action Plan Perbaikan</h3>
                    </div>
                    <span className="text-xs font-bold text-[#C8102E]">
                      {completedPlansCount} dari {studentData.actionPlans.length} selesai
                    </span>
                  </div>

                  <div className="space-y-3">
                    {studentData.actionPlans.map((plan) => (
                      <div
                        key={plan.id}
                        className={`rounded-2xl border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition ${
                          plan.selesai
                            ? 'bg-emerald-50/60 border-emerald-200/80'
                            : 'bg-white border-slate-200/80 hover:border-slate-300'
                        }`}
                      >
                        <div className="flex items-start gap-3.5">
                          <button
                            type="button"
                            onClick={() => toggleActionPlan(plan.id)}
                            disabled={plan.otomatis}
                            title={plan.otomatis ? 'Status mengikuti data akademik' : undefined}
                            className={`mt-0.5 w-5 h-5 rounded-md flex items-center justify-center border transition shrink-0 ${
                              plan.selesai
                                ? 'bg-emerald-600 border-emerald-600 text-white'
                                : 'bg-white border-slate-300'
                            } ${
                              plan.otomatis
                                ? 'cursor-not-allowed'
                                : 'cursor-pointer hover:border-[#C8102E]'
                            }`}
                          >
                            {plan.selesai && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                          </button>
                          <div>
                            <p
                              className={`text-sm font-bold ${
                                plan.selesai ? 'text-emerald-950' : 'text-slate-900'
                              }`}
                            >
                              {plan.judul}
                            </p>
                            <p
                              className={`text-xs mt-0.5 ${
                                plan.selesai ? 'text-emerald-700' : 'text-slate-500'
                              }`}
                            >
                              {plan.deskripsi}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2.5 self-end sm:self-center shrink-0">
                          {plan.selesai ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-emerald-100 text-emerald-800">
                              <span className="w-1.5 h-1.5 rounded-full bg-emerald-600" />
                              Selesai
                            </span>
                          ) : (
                            <span
                              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold ${
                                plan.tagType === 'danger'
                                  ? 'bg-rose-50 text-[#C8102E]'
                                  : 'bg-amber-50 text-amber-800'
                              }`}
                            >
                              <span
                                className={`w-1.5 h-1.5 rounded-full ${
                                  plan.tagType === 'danger' ? 'bg-[#C8102E]' : 'bg-amber-500'
                                }`}
                              />
                              {plan.tag}
                            </span>
                          )}

                          {plan.otomatis ? (
                            <span
                              className="px-3 py-1.5 text-[11px] font-medium text-slate-500"
                              title="Status mengikuti data akademik"
                            >
                              Dari data akademik
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => toggleActionPlan(plan.id)}
                              className="px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl transition cursor-pointer"
                            >
                              {plan.selesai ? 'Batalkan' : 'Update status'}
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </section>

                {/* Checklist Prasyarat Yudisium (FR-YUD-04) */}
                <section className="bg-white rounded-3xl border border-slate-200/80 p-6 shadow-xs flex flex-col justify-between">
                  <div>
                    <p className="text-[11px] font-bold tracking-wider text-slate-400 uppercase">
                      VALIDASI YUDISIUM (FR-12)
                    </p>
                    <h3 className="text-lg font-bold text-slate-900 mb-4">Prasyarat Kelulusan</h3>

                    <div className="space-y-3">
                      {studentData.yudisiumChecklist.map((syarat, idx) => (
                        <div
                          key={idx}
                          className="flex items-start gap-3 p-3 rounded-xl bg-slate-50/80 border border-slate-100"
                        >
                          <div
                            className={`mt-0.5 w-5 h-5 rounded-full flex items-center justify-center shrink-0 ${
                              syarat.terpenuhi
                                ? 'bg-emerald-100 text-emerald-700'
                                : 'bg-amber-100 text-amber-700'
                            }`}
                          >
                            {syarat.terpenuhi ? (
                              <Check className="w-3 h-3 stroke-[2.5]" />
                            ) : (
                              <Clock className="w-3 h-3" />
                            )}
                          </div>
                          <div>
                            <p className="text-xs font-bold text-slate-800">{syarat.item}</p>
                            <p className="text-[11px] text-slate-500 mt-0.5">{syarat.ket}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="mt-5 pt-4 border-t border-slate-100 text-[11px] text-slate-400 flex items-center gap-1.5">
                    <Lock className="w-3.5 h-3.5 shrink-0" />
                    <span>Data disinkronkan otomatis dari SIAKAD, SIM-TA & Perpustakaan.</span>
                  </div>
                </section>
              </div>
    </>
  );
}
