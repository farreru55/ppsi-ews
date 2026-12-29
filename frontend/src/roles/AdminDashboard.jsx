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
import TablePagination from '../components/TablePagination';
import useTablePagination from '../hooks/useTablePagination';

export default function AdminDashboard({
  weights,
  setWeights,
  totalWeight,
  thresholds,
  setThresholds,
  escalationParams,
  setEscalationParams,
  handleSaveConfig,
  handleManualScan,
  isScanning,
  auditLogs,
  systemHealth,
  showToastMessage,
}) {
  const [isExportingAudit, setIsExportingAudit] = useState(false);
  const [isExportingKtw, setIsExportingKtw] = useState(false);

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

  const handleDownloadAuditReport = async () => {
    setIsExportingAudit(true);
    try {
      const file = await api.downloadAdminAuditReport();
      triggerBlobDownload(file, `laporan-sistem-audit-ews-${getLocalDateSlug()}.pdf`);
      showToastMessage?.('Laporan tata kelola, kesehatan sistem & audit berhasil diunduh.');
    } catch (error) {
      showToastMessage?.(error.message || 'Gagal mengunduh laporan sistem & audit.', 'error');
    } finally {
      setIsExportingAudit(false);
    }
  };

  const handleDownloadKtwReport = async () => {
    setIsExportingKtw(true);
    try {
      const file = await api.downloadKtwReport();
      triggerBlobDownload(file, `laporan-ktw-institusi-${getLocalDateSlug()}.pdf`);
      showToastMessage?.('Laporan eksekutif KTW institusi berhasil diunduh.');
    } catch (error) {
      showToastMessage?.(error.message || 'Gagal mengunduh laporan KTW.', 'error');
    } finally {
      setIsExportingKtw(false);
    }
  };
  const auditPagination = useTablePagination(
    auditLogs,
    `${auditLogs.length}:${auditLogs[0]?.id || ''}`
  );

  const getHealthStyles = (level) => {
    if (level === 'danger') {
      return {
        iconBox: 'bg-rose-50 text-[#C8102E]',
        badge: 'bg-rose-50 text-[#C8102E]',
        dot: 'bg-[#C8102E]',
      };
    }
    if (level === 'warning') {
      return {
        iconBox: 'bg-amber-50 text-amber-600',
        badge: 'bg-amber-50 text-amber-700',
        dot: 'bg-amber-500',
      };
    }
    return {
      iconBox: 'bg-emerald-50 text-emerald-600',
      badge: 'bg-emerald-50 text-emerald-700',
      dot: 'bg-emerald-500',
    };
  };

  const scannerHealth = systemHealth?.scanner || { status: 'Memuat...', detail: 'Memeriksa status scanner', level: 'warning' };
  const waHealth = systemHealth?.whatsapp || { status: 'Memuat...', detail: 'Memeriksa WhatsApp API', level: 'warning' };
  const emailHealth = systemHealth?.email || { status: 'Memuat...', detail: 'Memeriksa Email SMTP', level: 'warning' };
  const scannerStyle = getHealthStyles(scannerHealth.level);
  const waStyle = getHealthStyles(waHealth.level);
  const emailStyle = getHealthStyles(emailHealth.level);

  return (
    <>
              <div id="sec-config" className="flex flex-wrap items-end justify-between gap-4 scroll-mt-24">
                <div>
                  <p className="text-[11px] font-bold tracking-[0.16em] text-[#C8102E] uppercase mb-1">
                    RULE CONFIGURATION
                  </p>
                  <h1 className="text-2xl sm:text-[28px] font-bold text-slate-900 tracking-tight">
                    Parameter Early Warning System
                  </h1>
                </div>

                <div className="flex items-center gap-2.5">
                  <span
                    className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold ${
                      totalWeight === 100
                        ? 'bg-emerald-50 text-emerald-700'
                        : 'bg-rose-50 text-[#C8102E]'
                    }`}
                  >
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${
                        totalWeight === 100 ? 'bg-emerald-500' : 'bg-[#C8102E]'
                      }`}
                    />
                    Total bobot {totalWeight}%
                  </span>

                  <button
                    type="button"
                    onClick={handleManualScan}
                    disabled={isScanning}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl transition cursor-pointer disabled:opacity-50"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${isScanning ? 'animate-spin' : ''}`} />
                    {isScanning ? 'Memindai...' : 'Pindai Manual'}
                  </button>

                  <button
                    type="button"
                    onClick={handleSaveConfig}
                    className="px-4 py-2 text-xs font-semibold text-white bg-[#C8102E] hover:bg-[#A50D26] rounded-xl transition cursor-pointer"
                  >
                    Simpan Aturan
                  </button>
                </div>
              </div>

              {/* 3 Kolom Konfigurasi Aturan */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
                {/* Kolom 1: Bobot Pilar Risiko */}
                <div className="bg-white rounded-3xl border border-slate-200/80 p-6 shadow-xs space-y-4">
                  <h3 className="text-base font-bold text-slate-900">Bobot pilar risiko</h3>

                  {[
                    { key: 'ta', label: 'Progres TA' },
                    { key: 'akademik', label: 'Akademik' },
                    { key: 'sskm', label: 'SSKM' },
                    { key: 'keuangan', label: 'Keuangan' }
                  ].map((item) => (
                    <div key={item.key}>
                      <div className="flex justify-between text-xs font-semibold mb-1.5">
                        <span className="text-slate-700">{item.label}</span>
                        <span className="text-[#C8102E]">{weights[item.key]}%</span>
                      </div>
                      <input
                        type="range"
                        min="0"
                        max="100"
                        step="5"
                        value={weights[item.key]}
                        onChange={(e) =>
                          setWeights({ ...weights, [item.key]: Number(e.target.value) })
                        }
                        className="w-full accent-[#C8102E] cursor-pointer"
                      />
                    </div>
                  ))}
                </div>

                {/* Kolom 2: Threshold Klasifikasi */}
                <div className="bg-white rounded-3xl border border-slate-200/80 p-6 shadow-xs space-y-4">
                  <h3 className="text-base font-bold text-slate-900">Threshold klasifikasi</h3>

                  <div>
                    <div className="flex justify-between text-xs font-semibold mb-1.5">
                      <span className="text-slate-700">Waspada / Kuning mulai</span>
                      <span className="text-[#C8102E]">{thresholds.kuning}</span>
                    </div>
                    <input
                      type="range"
                      min="20"
                      max="60"
                      value={thresholds.kuning}
                      onChange={(e) =>
                        setThresholds({ ...thresholds, kuning: Number(e.target.value) })
                      }
                      className="w-full accent-[#C8102E] cursor-pointer"
                    />
                  </div>

                  <div>
                    <div className="flex justify-between text-xs font-semibold mb-1.5">
                      <span className="text-slate-700">Red Alert mulai</span>
                      <span className="text-[#C8102E]">{thresholds.merah}</span>
                    </div>
                    <input
                      type="range"
                      min="60"
                      max="90"
                      value={thresholds.merah}
                      onChange={(e) =>
                        setThresholds({ ...thresholds, merah: Number(e.target.value) })
                      }
                      className="w-full accent-[#C8102E] cursor-pointer"
                    />
                  </div>

                  <div className="pt-1">
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Jadwal scan otomatis
                    </label>
                    <select
                      value={thresholds.jadwal}
                      onChange={(e) => setThresholds({ ...thresholds, jadwal: e.target.value })}
                      className="w-full px-3.5 py-2.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-[#C8102E]"
                    >
                      <option>Tengah & akhir semester</option>
                      <option>Setiap bulan (tanggal 1)</option>
                      <option>Mingguan (Senin 02.00 WIB)</option>
                    </select>
                  </div>
                </div>

                {/* Kolom 3: Parameter Eskalasi */}
                <div className="bg-white rounded-3xl border border-slate-200/80 p-6 shadow-xs flex flex-col justify-between">
                  <div className="space-y-4">
                    <h3 className="text-base font-bold text-slate-900">Parameter eskalasi</h3>

                    <div className="flex items-center justify-between gap-3 p-3.5 rounded-2xl border border-slate-200/80">
                      <div>
                        <p className="text-xs font-bold text-slate-800">N = Dosen Wali</p>
                        <p className="text-[11px] text-slate-400">Batas respons awal</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <input
                          type="number"
                          min="1"
                          max="14"
                          value={escalationParams.nDays}
                          onChange={(e) =>
                            setEscalationParams({ ...escalationParams, nDays: Number(e.target.value) })
                          }
                          className="w-14 px-2 py-1.5 text-center text-sm font-bold border border-slate-200 rounded-lg"
                        />
                        <span className="text-xs text-slate-500">hari</span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-3 p-3.5 rounded-2xl border border-slate-200/80">
                      <div>
                        <p className="text-xs font-bold text-slate-800">M = Kaprodi</p>
                        <p className="text-[11px] text-slate-400">Eskalasi kasus lanjutan</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <input
                          type="number"
                          min="7"
                          max="30"
                          value={escalationParams.mDays}
                          onChange={(e) =>
                            setEscalationParams({ ...escalationParams, mDays: Number(e.target.value) })
                          }
                          className="w-14 px-2 py-1.5 text-center text-sm font-bold border border-slate-200 rounded-lg"
                        />
                        <span className="text-xs text-slate-500">hari</span>
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 p-3.5 rounded-2xl bg-rose-50/70 border border-rose-100 flex items-start gap-2.5 text-[11px] text-[#C8102E]">
                    <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>Perubahan parameter dicatat secara append-only pada audit_log.</span>
                  </div>
                </div>
              </div>

              {/* Status Kesehatan Layanan Sistem (3 Kartu — Dinamis dari Backend & DB) */}
              <div id="sec-audit" className="grid grid-cols-1 md:grid-cols-3 gap-4 scroll-mt-24">
                <div className="bg-white rounded-2xl border border-slate-200/80 p-4 flex items-center justify-between shadow-2xs">
                  <div className="flex items-center gap-3">
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${scannerStyle.iconBox}`}>
                      <Activity className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="text-sm font-bold text-slate-800">Background Scanner</p>
                      <p className="text-xs text-slate-400">{scannerHealth.detail}</p>
                    </div>
                  </div>
                  <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ${scannerStyle.badge}`}>
                    <span className={`w-1.5 h-1.5 rounded-full ${scannerStyle.dot}`} />
                    {scannerHealth.status}
                  </span>
                </div>

                <div className="bg-white rounded-2xl border border-slate-200/80 p-4 flex items-center justify-between shadow-2xs">
                  <div className="flex items-center gap-3">
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${waStyle.iconBox}`}>
                      <MessageSquare className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="text-sm font-bold text-slate-800">WhatsApp API</p>
                      <p className="text-xs text-slate-400">{waHealth.detail}</p>
                    </div>
                  </div>
                  <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ${waStyle.badge}`}>
                    <span className={`w-1.5 h-1.5 rounded-full ${waStyle.dot}`} />
                    {waHealth.status}
                  </span>
                </div>

                <div className="bg-white rounded-2xl border border-slate-200/80 p-4 flex items-center justify-between shadow-2xs">
                  <div className="flex items-center gap-3">
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${emailStyle.iconBox}`}>
                      <FileText className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="text-sm font-bold text-slate-800">Email API (SMTP)</p>
                      <p className="text-xs text-slate-400">{emailHealth.detail}</p>
                    </div>
                  </div>
                  <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ${emailStyle.badge}`}>
                    <span className={`w-1.5 h-1.5 rounded-full ${emailStyle.dot}`} />
                    {emailHealth.status}
                  </span>
                </div>
              </div>

              {/* Rekam Jejak Append-Only Audit Log (BRL-16) */}
              <section className="bg-white rounded-3xl border border-slate-200/80 p-6 sm:p-7 shadow-xs">
                <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
                  <div>
                    <p className="text-[11px] font-bold tracking-wider text-slate-400 uppercase">
                      SYSTEM HEALTH & AUDIT LOG
                    </p>
                    <h3 className="text-lg font-bold text-slate-900">Rekam jejak append-only</h3>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-400 mr-1">
                      <Lock className="w-3.5 h-3.5" />
                      Tidak dapat dihapus
                    </span>
                    <button
                      type="button"
                      onClick={handleDownloadKtwReport}
                      disabled={isExportingKtw}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl shadow-2xs transition cursor-pointer disabled:opacity-50"
                    >
                      <FileText className={`w-3.5 h-3.5 text-[#C8102E] ${isExportingKtw ? 'animate-pulse' : ''}`} />
                      {isExportingKtw ? 'Membuat...' : 'Laporan KTW (PDF)'}
                    </button>
                    <button
                      type="button"
                      onClick={handleDownloadAuditReport}
                      disabled={isExportingAudit}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#C8102E] hover:bg-[#A50D26] rounded-xl shadow-2xs transition cursor-pointer disabled:opacity-50"
                    >
                      <Download className={`w-3.5 h-3.5 ${isExportingAudit ? 'animate-pulse' : ''}`} />
                      {isExportingAudit ? 'Membuat laporan...' : 'Unduh Laporan Sistem & Audit (PDF)'}
                    </button>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-slate-100 text-[11px] font-bold tracking-wider text-slate-400 uppercase">
                        <th className="pb-3 pr-4">WAKTU</th>
                        <th className="pb-3 px-4">KATEGORI</th>
                        <th className="pb-3 px-4">AKTIVITAS</th>
                        <th className="pb-3 px-4">KANAL / AKTOR</th>
                        <th className="pb-3 pl-4 text-right">STATUS</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-xs sm:text-sm">
                      {auditPagination.pageItems.map((log) => (
                        <tr key={log.id} className="hover:bg-slate-50/70 transition">
                          <td className="py-3.5 pr-4 text-slate-500 whitespace-nowrap">{log.waktu}</td>
                          <td className="py-3.5 px-4 font-bold text-slate-800">{log.kategori}</td>
                          <td className="py-3.5 px-4 text-slate-600">{log.aktivitas}</td>
                          <td className="py-3.5 px-4 text-slate-500">{log.kanal}</td>
                          <td className="py-3.5 pl-4 text-right">
                            <span
                              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ${
                                log.badgeType === 'warning'
                                  ? 'bg-amber-50 text-amber-800'
                                  : 'bg-emerald-50 text-emerald-700'
                              }`}
                            >
                              <span
                                className={`w-1.5 h-1.5 rounded-full ${
                                  log.badgeType === 'warning' ? 'bg-amber-500' : 'bg-emerald-500'
                                }`}
                              />
                              {log.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                      {auditLogs.length === 0 && (
                        <tr><td colSpan="5" className="py-8 text-center text-sm text-slate-400">Belum ada aktivitas audit.</td></tr>
                      )}
                    </tbody>
                  </table>
                </div>
                <TablePagination {...auditPagination} />
              </section>
    </>
  );
}
