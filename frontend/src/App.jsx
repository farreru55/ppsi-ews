import React, { useState, useMemo, useEffect, useCallback } from 'react';
import MahasiswaDashboard from './roles/MahasiswaDashboard';
import DosenDashboard from './roles/DosenDashboard';
import KaprodiDashboard from './roles/KaprodiDashboard';
import AdminDashboard from './roles/AdminDashboard';
import DosbingDashboard from './roles/DosbingDashboard';
import { api, clearTokens, getAccessToken } from './api';
import {
  ShieldCheck,
  TrendingUp,
  BookOpen,
  CheckCircle2,
  LogOut,
  Search,
  Bell,
  Eye,
  EyeOff,
  ArrowRight,
  Clock,
  AlertTriangle,
  Users,
  FileText,
  Sliders,
  Activity,
  Check,
  X,
  MessageSquare,
  Download,
  RefreshCw,
  Lock,
  Calendar,
  Award,
  CreditCard,
  GraduationCap,
  Play
} from 'lucide-react';
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  RadialBarChart,
  RadialBar,
  PolarAngleAxis
} from 'recharts';

// ============================================================================
// KOMPONEN LOGO UNIVERSITAS DINAMIKA (MENGAMBIL DARI public/logo-undika.png)
// ============================================================================
function UndikaLogo({ size = 'md' }) {
  const heightClass = size === 'lg' ? 'h-12' : 'h-9';

  return (
    <div className="flex items-center select-none">
      <img
        src="/logo-undika.png"
        alt="Logo Universitas Dinamika"
        className={`${heightClass} w-auto object-contain`}
      />
    </div>
  );
}

// ============================================================================
// STRUKTUR STATE KOSONG (SEMUA DATA DIAMBIL DARI BACKEND & POSTGRESQL)
// ============================================================================
const EMPTY_STUDENT_DATA = {
  nim: '-',
  nama: '-',
  prodi: '-',
  angkatan: '-',
  semester: '-',
  sisaMasaStudi: '-',
  skorTotal: 0,
  status: 'HIJAU',
  perubahanSkor: 0,
  terakhirDipindai: '-',
  pilar: [],
  milestones: [],
  bimbinganTerverifikasi: 0,
  bimbinganMinimal: 8,
  yudisiumChecklist: [],
  actionPlans: []
};

const ROLE_HOME_PATHS = {
  MAHASISWA: '/mahasiswa',
  DOSEN_WALI: '/dosen-wali',
  DOSBING_TA: '/dosen-pembimbing',
  KAPRODI: '/kaprodi',
  SEKRETARIS_PIMPINAN: '/sekretaris-pimpinan',
};

const ROLE_INITIAL_NAV = {
  MAHASISWA: 'status',
  DOSEN_WALI: 'matriks',
  DOSBING_TA: 'bimbingan',
  KAPRODI: 'health',
  SEKRETARIS_PIMPINAN: 'config',
};

// ============================================================================
// KOMPONEN UTAMA APLIKASI
// ============================================================================
export default function App() {
  // Auth & RBAC State
  const [currentUser, setCurrentUser] = useState(null);
  const [isRestoringSession, setIsRestoringSession] = useState(() => Boolean(getAccessToken()));
  const [loginInput, setLoginInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loginError, setLoginError] = useState('');

  // Active Navigation Module per Role
  const [activeNav, setActiveNav] = useState('status');

  // Toast Notification State
  const [toast, setToast] = useState(null);

  // Mahasiswa States
  const [studentData, setStudentData] = useState(EMPTY_STUDENT_DATA);
  const [selectedMilestoneId, setSelectedMilestoneId] = useState(3);

  // Dosen Wali & Dosbing States
  const [advisees, setAdvisees] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('SEMUA');
  const [sortOrder, setSortOrder] = useState('DESC');
  const [drawerStudent, setDrawerStudent] = useState(null);
  const [counselingStudent, setCounselingStudent] = useState(null);
  const [counselingLogs, setCounselingLogs] = useState([]);
  const getLocalDateString = (offsetDays = 0) => {
    const d = new Date();
    d.setDate(d.getDate() + offsetDays);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  };

  const JADWAL_SCAN_OPTIONS = [
    'Tengah & akhir semester',
    'Setiap bulan (tanggal 1)',
    'Mingguan (Senin 02.00 WIB)',
  ];

  const [counselingForm, setCounselingForm] = useState(() => ({
    tanggal: getLocalDateString(0),
    target: getLocalDateString(14),
    kendala: '',
    rekomendasi: ''
  }));

  // Kaprodi States
  const [escalations, setEscalations] = useState([]);
  const [statusDistribution, setStatusDistribution] = useState([]);
  const [ktwTrend, setKtwTrend] = useState([]);
  const [taBottlenecks, setTaBottlenecks] = useState([]);
  const [escalationMThreshold, setEscalationMThreshold] = useState(null);
  const [analyticsUpdatedAt, setAnalyticsUpdatedAt] = useState(null);
  const [escalationModalItem, setEscalationModalItem] = useState(null);
  const [escalationNote, setEscalationNote] = useState('');

  // Admin States
  const [weights, setWeights] = useState({
    ta: 40,
    akademik: 30,
    sskm: 15,
    keuangan: 15
  });
  const [thresholds, setThresholds] = useState({
    kuning: 40,
    merah: 70,
    jadwal: 'Tengah & akhir semester'
  });
  const [escalationParams, setEscalationParams] = useState({
    nDays: 3,
    mDays: 14
  });
  const [auditLogs, setAuditLogs] = useState([]);
  const [systemHealth, setSystemHealth] = useState(null);
  const [isScanning, setIsScanning] = useState(false);
  const [ktwStats, setKtwStats] = useState({
    total: 0, hijau: 0, kuning: 0, merah: 0, rasioKtw: 0
  });

  const showToastMessage = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3500);
  };

  // ============================================================================
  // HANDLERS: AUTENTIKASI (PR-01)
  // ============================================================================
  const mapBackendUser = useCallback((user, tokenRoles = user?.roles || []) => {
    const roles = tokenRoles;
    const name = user?.fullName || user?.nama || user?.username || 'Pengguna';
    const initials = name
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((s) => s[0].toUpperCase())
      .join('') || 'EW';

    if (roles.includes('SEKRETARIS_PIMPINAN')) {
      return {
        role: 'SEKRETARIS_PIMPINAN',
        roleLabel: 'Sekretaris Pimpinan',
        name,
        subtitle: 'Sekretaris Pimpinan',
        initials,
        raw: user,
      };
    }
    if (roles.includes('KAPRODI')) {
      return {
        role: 'KAPRODI',
        roleLabel: 'Kaprodi & Koordinator TA',
        name,
        subtitle: 'Kaprodi • S1 SI',
        initials,
        raw: user,
      };
    }
    if (roles.includes('DOSEN_WALI')) {
      return {
        role: 'DOSEN_WALI',
        roleLabel: 'Dosen Wali',
        name,
        subtitle: 'Dosen Wali',
        initials,
        raw: user,
      };
    }
    if (roles.includes('DOSBING_TA')) {
      return {
        role: 'DOSBING_TA',
        roleLabel: 'Dosen Pembimbing',
        name,
        subtitle: 'Dosen Pembimbing TA',
        initials,
        raw: user,
      };
    }
    return {
      role: 'MAHASISWA',
      roleLabel: 'Mahasiswa',
      name,
      subtitle: `Mahasiswa • ${user?.nim || user?.username || ''}`,
      initials,
      raw: user,
    };
  }, []);

  useEffect(() => {
    let cancelled = false;

    const restoreSession = async () => {
      if (!getAccessToken()) {
        setIsRestoringSession(false);
        return;
      }

      try {
        const user = await api.me();
        if (cancelled) return;

        const mapped = mapBackendUser(user);
        setCurrentUser(mapped);
        setActiveNav(ROLE_INITIAL_NAV[mapped.role] || 'status');
        window.history.replaceState({}, '', ROLE_HOME_PATHS[mapped.role] || '/');
      } catch (err) {
        if (cancelled) return;
        if (err.status === 401) clearTokens();
        setLoginError(
          err.status === 401
            ? 'Sesi login telah berakhir. Silakan masuk kembali.'
            : 'Sesi tidak dapat dipulihkan. Periksa koneksi, lalu muat ulang halaman.'
        );
      } finally {
        if (!cancelled) setIsRestoringSession(false);
      }
    };

    restoreSession();
    return () => {
      cancelled = true;
    };
  }, [mapBackendUser]);

  useEffect(() => {
    if (!currentUser?.raw) return;
    const loadRoleData = async () => {
      try {
        if (currentUser.role === 'MAHASISWA') {
          const risk = await api.getMyRisk();
          if (risk) {
            setStudentData(risk);
            const activeMs = risk.milestones?.find((m) => m.status === 'AKTIF');
            if (activeMs) setSelectedMilestoneId(activeMs.id);
          }
        } else if (currentUser.role === 'DOSEN_WALI') {
          const [adviseesRaw, counselingRaw] = await Promise.all([
            api.getAdvisees().catch(() => []),
            api.getCounselingLogs().catch(() => []),
          ]);
          setAdvisees(Array.isArray(adviseesRaw) ? adviseesRaw : []);
          const currentNidn = currentUser.raw.nidn;
          setCounselingLogs(
            Array.isArray(counselingRaw)
              ? counselingRaw.filter((log) => log.nidn === currentNidn)
              : []
          );
        } else if (currentUser.role === 'KAPRODI') {
          const [analytics, escalationsRaw] = await Promise.all([
            api.getKtwAnalytics(),
            api.getEscalations().catch(() => []),
          ]);

          if (analytics) {
            if (analytics.statusDistribution) setStatusDistribution(analytics.statusDistribution);
            if (analytics.ktwTrend) setKtwTrend(analytics.ktwTrend);
            if (analytics.taBottlenecks) setTaBottlenecks(analytics.taBottlenecks);
            if (analytics.summary) setKtwStats(analytics.summary);
            setEscalationMThreshold(analytics.escalationMThreshold);
            setAnalyticsUpdatedAt(analytics.timestamp);
          }
          setEscalations(Array.isArray(escalationsRaw) ? escalationsRaw : []);
        } else if (currentUser.role === 'SEKRETARIS_PIMPINAN') {
          const [configRaw, auditRaw, healthRaw] = await Promise.all([
            api.getConfig().catch(() => []),
            api.getAuditLogs(50).catch(() => []),
            api.getSystemHealth().catch(() => null),
          ]);
          if (healthRaw) setSystemHealth(healthRaw);

          if (Array.isArray(configRaw) && configRaw.length > 0) {
            const findVal = (param, fallback) => {
              const c = configRaw.find(r => r.parameter === param);
              return c ? parseFloat(c.nilai) : fallback;
            };
            setWeights({
              ta: findVal('BOBOT_TA', 40),
              akademik: findVal('BOBOT_AKADEMIK', 30),
              sskm: findVal('BOBOT_SSKM', 15),
              keuangan: findVal('BOBOT_KEUANGAN', 15),
            });
            const jadwalCode = Math.round(findVal('JADWAL_SCAN', 1));
            const jadwalLabel = JADWAL_SCAN_OPTIONS[jadwalCode - 1] || JADWAL_SCAN_OPTIONS[0];
            setThresholds(prev => ({
              ...prev,
              kuning: findVal('BATAS_KUNING', 40),
              merah: findVal('BATAS_MERAH', 70),
              jadwal: jadwalLabel,
            }));
            setEscalationParams({
              nDays: findVal('N_HARI', 3),
              mDays: findVal('M_HARI', 14),
            });
          }

          const auditList = Array.isArray(auditRaw) ? auditRaw : (auditRaw?.data || []);
          setAuditLogs(auditList);
        }
      } catch (err) {
        console.warn('Gagal memuat data dari backend:', err.message);
      }
    };
    loadRoleData();
  }, [currentUser]);

  const handleLogin = async (e) => {
    e.preventDefault();
    const username = loginInput.trim();
    const password = passwordInput;

    if (!username) {
      setLoginError('Masukkan username atau NIM Anda.');
      return;
    }
    if (!password) {
      setLoginError('Masukkan kata sandi Anda.');
      return;
    }

    setLoginError('');
    try {
      const data = await api.login(username, password);
      let tokenRoles = data.user?.roles || [];
      const accessToken = getAccessToken();
      if (accessToken) {
        const encodedPayload = accessToken.split('.')[1];
        if (encodedPayload) {
          try {
            const base64Payload = encodedPayload.replace(/-/g, '+').replace(/_/g, '/');
            const payload = JSON.parse(atob(base64Payload.padEnd(Math.ceil(base64Payload.length / 4) * 4, '=')));
            if (Array.isArray(payload.roles)) tokenRoles = payload.roles;
          } catch {
            setLoginError('Token autentikasi tidak valid. Silakan coba masuk kembali.');
            return;
          }
        }
      }
      const mapped = mapBackendUser(data.user, tokenRoles);
      setCurrentUser(mapped);
      window.history.replaceState({}, '', ROLE_HOME_PATHS[mapped.role] || '/');
      setActiveNav(ROLE_INITIAL_NAV[mapped.role] || 'status');
    } catch (err) {
      setLoginError(err.message || 'Login gagal. Pastikan server backend berjalan.');
    }
  };

  const handleLogout = () => {
    clearTokens();
    window.history.replaceState({}, '', '/');
    setCurrentUser(null);
    setLoginInput('');
    setPasswordInput('');
    setDrawerStudent(null);
    setCounselingStudent(null);
    setCounselingLogs([]);
  };

  // ============================================================================
  // HANDLERS: MAHASISWA ACTION PLAN (FR-DSH-05)
  // ============================================================================
  const toggleActionPlan = async (planId) => {
    const targetPlan = studentData.actionPlans.find((p) => p.id === planId);
    const nextSelesai = targetPlan ? !targetPlan.selesai : true;
    setStudentData((prev) => {
      const updatedPlans = prev.actionPlans.map((plan) =>
        plan.id === planId ? { ...plan, selesai: !plan.selesai } : plan
      );
      return {
        ...prev,
        actionPlans: updatedPlans,
      };
    });
    if (currentUser?.raw && planId != null) {
      try {
        await api.updateActionPlan(planId, nextSelesai ? 'SELESAI' : 'BELUM');
        const refreshed = await api.getMyRisk();
        if (refreshed) setStudentData(refreshed);
      } catch (err) {
        console.warn('Gagal update action plan ke backend:', err.message);
      }
    }
    showToastMessage('Status Action Plan berhasil diperbarui.');
  };

  // ============================================================================
  // HANDLERS: DOSEN WALI & KONSELING (BRL-16 APPEND-ONLY)
  // ============================================================================
  const filteredAdvisees = useMemo(() => {
    const statusPriority = { MERAH: 0, KUNING: 1, HIJAU: 2 };
    return advisees
      .filter((m) => {
        const matchSearch =
          m.nama.toLowerCase().includes(searchQuery.toLowerCase()) ||
          m.nim.includes(searchQuery);
        const matchStatus = statusFilter === 'SEMUA' || m.status === statusFilter;
        return matchSearch && matchStatus;
      })
      .sort((a, b) => {
        const prioA = statusPriority[a.status] ?? 3;
        const prioB = statusPriority[b.status] ?? 3;
        if (prioA !== prioB) {
          return sortOrder === 'DESC' ? prioA - prioB : prioB - prioA;
        }
        return sortOrder === 'DESC' ? b.skor - a.skor : a.skor - b.skor;
      });
  }, [advisees, searchQuery, statusFilter, sortOrder]);

  const handleSaveCounseling = async (e) => {
    e.preventDefault();
    if (!counselingForm.kendala.trim() || !counselingForm.rekomendasi.trim()) {
      showToastMessage('Catatan kendala dan rekomendasi wajib diisi.', 'error');
      return;
    }

    if (currentUser?.raw) {
    try {
      const payload = {
        tglKonseling: counselingForm.tanggal,
        target: counselingForm.target,
        catatan: counselingForm.kendala,
        tindakLanjut: counselingForm.rekomendasi,
      };
      if (currentUser.role === 'DOSBING_TA') {
        await api.createTaCounseling({ ...payload, nim: counselingStudent.nim });
      } else {
        await api.createCounseling(counselingStudent.nim, payload);
      }
      } catch (err) {
        showToastMessage(err.message || 'Gagal menyimpan catatan konseling ke backend.', 'error');
        return;
      }
    }

    const newLog = {
      id: `CNS-${18 + counselingLogs.length}`,
      nim: counselingStudent.nim,
      nidn: currentUser?.raw?.nidn,
      nama: counselingStudent.nama,
      tanggal: counselingForm.tanggal,
      target: counselingForm.target,
      kendala: counselingForm.kendala,
      rekomendasi: counselingForm.rekomendasi
    };

    setCounselingLogs([newLog, ...counselingLogs]);
    setCounselingForm({
      tanggal: getLocalDateString(0),
      target: getLocalDateString(14),
      kendala: '',
      rekomendasi: ''
    });
    setCounselingStudent(null);
    showToastMessage(`Catatan konseling ${newLog.nama} tersimpan (append-only).`);
  };

  // ============================================================================
  // HANDLERS: KAPRODI ESKALASI & EKSPOR (FR-DSH-07)
  // ============================================================================
  const handleConfirmEscalation = async (e) => {
    e.preventDefault();
    if (!escalationModalItem) return;

    const cleanedNote = escalationNote.trim();
    if (!cleanedNote) {
      showToastMessage('Catatan keputusan tindak lanjut wajib diisi.', 'error');
      return;
    }

    if (currentUser?.raw) {
      if (escalationModalItem.id == null) {
        showToastMessage('ID eskalasi tidak tersedia. Tindak lanjut belum disimpan.', 'error');
        return;
      }

      try {
        await api.updateEscalation(escalationModalItem.id, {
          statusRespons: 'DIRESPONS',
          catatanTindakLanjut: cleanedNote,
        });
      } catch (err) {
        showToastMessage(err.message || 'Gagal memperbarui eskalasi di backend.', 'error');
        return;
      }
    }

    setEscalations((prev) =>
      prev.map((item) =>
        item.id === escalationModalItem.id
          ? { ...item, ditindaklanjuti: true, catatanKaprodi: cleanedNote }
          : item
      )
    );
    showToastMessage(`Tindak lanjut kasus ${escalationModalItem.nama} berhasil dicatat.`);
    setEscalationModalItem(null);
    setEscalationNote('');
  };

  // ============================================================================
  // HANDLERS: SEKRETARIS PIMPINAN CONFIG & MANUAL SCAN (POST /scans, BRL-16)
  // ============================================================================
  const totalWeight = weights.ta + weights.akademik + weights.sskm + weights.keuangan;

  const handleSaveConfig = async () => {
    if (totalWeight !== 100) {
      showToastMessage(`Total bobot harus tepat 100% (saat ini ${totalWeight}%).`, 'error');
      return;
    }

    const jadwalIdx = JADWAL_SCAN_OPTIONS.indexOf(thresholds.jadwal);
    const jadwalCode = jadwalIdx >= 0 ? jadwalIdx + 1 : 1;

    if (currentUser?.raw) {
      try {
        await api.updateConfig({
          BOBOT_TA: weights.ta,
          BOBOT_AKADEMIK: weights.akademik,
          BOBOT_SSKM: weights.sskm,
          BOBOT_KEUANGAN: weights.keuangan,
          BATAS_KUNING: thresholds.kuning,
          BATAS_MERAH: thresholds.merah,
          JADWAL_SCAN: jadwalCode,
          N_HARI: escalationParams.nDays,
          M_HARI: escalationParams.mDays,
        });
      } catch (err) {
        showToastMessage(err.message || 'Gagal menyimpan konfigurasi ke backend.', 'error');
        return;
      }
    }

    const newAudit = {
      id: `AUD-${101 + auditLogs.length}`,
      waktu: 'Hari ini • Baru saja',
      kategori: 'Konfigurasi',
      aktivitas: `Bobot (${weights.ta}/${weights.akademik}/${weights.sskm}/${weights.keuangan}) & Eskalasi (N=${escalationParams.nDays}, M=${escalationParams.mDays}) diperbarui`,
      kanal: 'ADM-001',
      status: 'Tercatat',
      badgeType: 'success'
    };

    setAuditLogs([newAudit, ...auditLogs]);
    showToastMessage('Konfigurasi aturan disimpan & dicatat ke audit_log.');
  };

  const handleManualScan = async () => {
    if (isScanning) return;
    setIsScanning(true);
    let scanCompleted = false;
    try {
      const res = await api.triggerScan();
      const scannedCount = res?.totalMahasiswa;
      if (!Number.isInteger(scannedCount) || scannedCount < 0) {
        throw new Error('Jumlah mahasiswa tidak tersedia dari hasil pemindaian.');
      }
      scanCompleted = true;

      const [auditRaw, healthRaw] = await Promise.all([
        api.getAuditLogs(50),
        api.getSystemHealth().catch(() => null),
      ]);
      if (healthRaw) setSystemHealth(healthRaw);
      const auditList = Array.isArray(auditRaw) ? auditRaw : auditRaw?.data;
      if (!Array.isArray(auditList)) {
        throw new Error('Respons rekam jejak tidak valid.');
      }

      setAuditLogs(auditList);
      showToastMessage(
        `Pemindaian manual selesai: ${scannedCount.toLocaleString('id-ID')} mahasiswa dipindai.`
      );
    } catch (err) {
      showToastMessage(
        scanCompleted
          ? `Pemindaian berhasil, tetapi rekam jejak gagal diperbarui: ${err.message}`
          : err.message || 'Gagal menjalankan pemindaian manual.',
        'error'
      );
    } finally {
      setIsScanning(false);
    }
  };

  // ============================================================================
  // VIEW 1: HALAMAN LOGIN (GAMBAR 4.3 SDD)
  // ============================================================================
  if (isRestoringSession) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-rose-50/80 via-slate-50 to-slate-100 flex flex-col items-center justify-center p-4 font-sans text-slate-800">
        <UndikaLogo size="lg" />
        <p className="mt-5 text-sm text-slate-500">Memulihkan sesi login...</p>
      </div>
    );
  }

  if (!currentUser) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-rose-50/80 via-slate-50 to-slate-100 flex flex-col items-center justify-center p-4 font-sans text-slate-800">
        <div className="w-full max-w-[440px] bg-white rounded-3xl shadow-xl shadow-slate-200/70 border border-slate-100 p-8 sm:p-10">
          <div className="flex justify-center mb-6">
            <UndikaLogo size="lg" />
          </div>

          <div className="text-center mb-7">
            <p className="text-[11px] font-bold tracking-[0.2em] text-[#C8102E] uppercase mb-1.5">
              EARLY WARNING SYSTEM
            </p>
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
              Masuk ke akun Anda
            </h1>
          </div>

          <form onSubmit={handleLogin} className="space-y-5">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-2">
                Username / NIM
              </label>
              <div className="relative">
                <span className="absolute inset-y-0 left-3.5 flex items-center text-slate-400">
                  <Users className="w-4 h-4" />
                </span>
                <input
                  type="text"
                  required
                  value={loginInput}
                  onChange={(e) => setLoginInput(e.target.value)}
                  placeholder="Contoh: mahasiswa, doswal, dosbing, dosbing2, kaprodi, sekpim"
                  className="w-full pl-10 pr-4 py-3 text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#C8102E]/20 focus:border-[#C8102E] transition"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="block text-xs font-semibold text-slate-700">
                  Kata sandi
                </label>
                <button
                  type="button"
                  onClick={() => showToastMessage('Hubungi Helpdesk IT BAAK Universitas Dinamika untuk reset SSO.')}
                  className="text-xs font-semibold text-[#C8102E] hover:underline"
                >
                  Lupa kata sandi?
                </button>
              </div>
              <div className="relative">
                <span className="absolute inset-y-0 left-3.5 flex items-center text-slate-400">
                  <ShieldCheck className="w-4 h-4" />
                </span>
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={passwordInput}
                  onChange={(e) => setPasswordInput(e.target.value)}
                  placeholder="Masukkan kata sandi"
                  className="w-full pl-10 pr-14 py-3 text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#C8102E]/20 focus:border-[#C8102E] transition"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-3.5 flex items-center text-xs font-medium text-slate-500 hover:text-slate-800"
                >
                  {showPassword ? 'Sembunyi' : 'Lihat'}
                </button>
              </div>
            </div>

            {loginError && (
              <p className="text-xs text-red-600 bg-red-50 border border-red-100 px-3 py-2 rounded-lg">
                {loginError}
              </p>
            )}

            <button
              type="submit"
              className="w-full py-3.5 px-4 bg-[#C8102E] hover:bg-[#A50D26] text-white text-sm font-semibold rounded-xl shadow-md shadow-red-600/20 flex items-center justify-center gap-2 transition cursor-pointer"
            >
              <span>Masuk</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

        </div>

        <p className="mt-6 text-xs text-slate-400">
          Prodi S1 Sistem Informasi • Universitas Dinamika © 2026
        </p>

        {toast && (
          <div className="fixed bottom-5 right-5 bg-slate-900 text-white text-xs font-medium px-4 py-3 rounded-xl shadow-lg z-50">
            {toast.message}
          </div>
        )}
      </div>
    );
  }

  // ============================================================================
  // KONFIGURASI MENU SIDEBAR BERDASARKAN PERAN (RBAC)
  // ============================================================================
  const navMenusByRole = {
    MAHASISWA: [
      { id: 'status', label: 'Status Risiko', icon: ShieldCheck, sectionId: 'sec-status' },
      { id: 'faktor', label: 'Faktor Risiko', icon: TrendingUp, sectionId: 'sec-faktor' },
      { id: 'milestone', label: 'Milestone TA', icon: BookOpen, sectionId: 'sec-milestone' },
      { id: 'action', label: 'Action Plan', icon: CheckCircle2, sectionId: 'sec-action' }
    ],
    DOSEN_WALI: [
      { id: 'matriks', label: 'Matriks & Tindak Lanjut', icon: Users, sectionId: 'sec-matriks' },
      { id: 'riwayat-konseling', label: 'Riwayat Konseling', icon: FileText, sectionId: 'sec-konseling' },
      { id: 'laporan-konseling', label: 'Laporan Konseling', icon: FileText, sectionId: 'sec-laporan-konseling' }
    ],
    DOSBING_TA: [
      { id: 'bimbingan', label: 'Mahasiswa Bimbingan TA', icon: BookOpen, sectionId: 'sec-dosbing' },
      { id: 'bimbingan-history', label: 'Riwayat Bimbingan TA', icon: FileText, sectionId: 'sec-bimbingan-history' }
    ],
    KAPRODI: [
      { id: 'health', label: 'Health KTW', icon: TrendingUp, sectionId: 'sec-health' },
      { id: 'bottleneck', label: 'Bottleneck TA', icon: BookOpen, sectionId: 'sec-bottleneck' },
      { id: 'eskalasi', label: 'Antrean Eskalasi', icon: Bell, sectionId: 'sec-eskalasi' }
    ],
    SEKRETARIS_PIMPINAN: [
      { id: 'config', label: 'Konfigurasi Aturan', icon: Sliders, sectionId: 'sec-config' },
      { id: 'audit', label: 'Health & Audit Log', icon: Activity, sectionId: 'sec-audit' }
    ]
  };

  const currentNavMenus = navMenusByRole[currentUser.role] || [];

  const handleNavClick = (menu) => {
    setActiveNav(menu.id);
    const el = document.getElementById(menu.sectionId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const selectedMilestoneObj =
    studentData.milestones.find((m) => m.id === selectedMilestoneId) ||
    studentData.milestones[2] ||
    { id: 0, tahap: '-', status: 'MENUNGGU', durasi: '-', keterangan: '-' };

  const completedPlansCount = studentData.actionPlans.filter((p) => p.selesai).length;

  // Data Gauge Chart untuk Hero Card Mahasiswa
  const gaugeData = [{ name: 'Skor', value: studentData.skorTotal, fill: '#F59E0B' }];

  return (
    <div className="min-h-screen bg-[#F8F9FA] flex flex-col lg:flex-row font-sans text-slate-800">
      {/* ========================================================================
          SIDEBAR KIRI (KONSISTEN DENGAN PROTOTYPE FIGMA)
      ======================================================================== */}
      <aside className="w-full lg:w-[250px] bg-white border-b lg:border-b-0 lg:border-r border-slate-200/80 flex flex-col justify-between shrink-0 lg:sticky lg:top-0 lg:h-screen z-20">
        <div>
          {/* Logo Header */}
          <div className="px-6 py-5 border-b border-slate-100 flex items-center justify-between">
            <UndikaLogo size="md" />
            <button
              onClick={handleLogout}
              className="lg:hidden text-xs font-medium text-slate-500 hover:text-[#C8102E] flex items-center gap-1"
            >
              <LogOut className="w-4 h-4" />
              Keluar
            </button>
          </div>

          {/* Mode Akses Card */}
          <div className="p-4">
            <div className="bg-slate-50 border border-slate-200/70 rounded-xl px-4 py-3">
              <p className="text-[10px] font-bold tracking-wider text-slate-400 uppercase mb-0.5">
                MODE AKSES
              </p>
              <p className="text-sm font-bold text-slate-800">{currentUser.roleLabel}</p>
            </div>
          </div>

          {/* Navigasi Modul Dashboard */}
          <div className="px-3 pb-4">
            <p className="px-3 text-[10px] font-bold tracking-wider text-slate-400 uppercase mb-2">
              MODUL DASHBOARD
            </p>
            <nav className="flex lg:flex-col gap-1 overflow-x-auto pb-1 lg:pb-0">
              {currentNavMenus.map((menu) => {
                const Icon = menu.icon;
                const isActive = activeNav === menu.id;
                return (
                  <button
                    key={menu.id}
                    onClick={() => handleNavClick(menu)}
                    className={`relative flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition whitespace-nowrap cursor-pointer ${
                      isActive
                        ? 'bg-rose-50/90 text-[#C8102E] font-semibold'
                        : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                    }`}
                  >
                    {isActive && (
                      <span className="hidden lg:block absolute left-0 top-2 bottom-2 w-1 bg-[#C8102E] rounded-r-full" />
                    )}
                    <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-[#C8102E]' : 'text-slate-400'}`} />
                    <span>{menu.label}</span>
                  </button>
                );
              })}
            </nav>
          </div>
        </div>

        {/* Tombol Keluar & Switch Role */}
        <div className="hidden lg:block p-4 border-t border-slate-100">
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-2.5 px-3.5 py-2.5 text-sm font-medium text-slate-600 hover:text-[#C8102E] hover:bg-rose-50/60 rounded-xl transition cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Keluar</span>
          </button>
        </div>
      </aside>

      {/* ========================================================================
          KONTEN UTAMA KANAN
      ======================================================================== */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="h-16 bg-white border-b border-slate-200/80 px-4 sm:px-8 flex items-center justify-between sticky top-0 z-30">
          <div className="flex items-center gap-2.5 text-slate-400 text-sm">
            <Search className="w-4 h-4" />
            <span className="truncate">Early Warning System Kelulusan Mahasiswa</span>
          </div>

          <div className="flex items-center gap-3 sm:gap-4">
            {(() => {
              let notifMsg = 'Tidak ada peringatan aktif saat ini.';
              let hasAlert = false;
              if (currentUser.role === 'MAHASISWA') {
                if (studentData.status === 'MERAH' || studentData.status === 'KUNING') {
                  hasAlert = true;
                  notifMsg = `Peringatan Status ${studentData.status} (Skor ${studentData.skorTotal}): ${studentData.pemicuUtama || 'Periksa Action Plan Anda.'}`;
                }
              } else if (currentUser.role === 'DOSEN_WALI') {
                const riskCount = advisees.filter((a) => a.status === 'MERAH' || a.status === 'KUNING').length;
                if (riskCount > 0) {
                  hasAlert = true;
                  notifMsg = `Terdapat ${riskCount} mahasiswa perwalian berstatus Kuning/Merah yang perlu ditindaklanjuti.`;
                }
              } else if (currentUser.role === 'KAPRODI') {
                const pendingEsc = escalations.filter((e) => !e.ditindaklanjuti).length;
                if (pendingEsc > 0) {
                  hasAlert = true;
                  notifMsg = `Terdapat ${pendingEsc} kasus eskalasi kritis yang menunggu keputusan prodi.`;
                }
              }
              return (
                <button
                  onClick={() => showToastMessage(notifMsg, hasAlert ? 'error' : 'success')}
                  className="relative p-2 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-xl border border-slate-200/70 transition cursor-pointer"
                  title="Notifikasi Sistem"
                >
                  <Bell className="w-4 h-4" />
                  {hasAlert && (
                    <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-[#C8102E] rounded-full" />
                  )}
                </button>
              );
            })()}

            <div className="flex items-center gap-3 pl-1">
              <div className="w-9 h-9 rounded-xl bg-[#B91C1C] text-white font-bold text-xs flex items-center justify-center shadow-sm">
                {currentUser.initials}
              </div>
              <div className="hidden sm:block leading-tight">
                <p className="text-sm font-bold text-slate-800">{currentUser.name}</p>
                <p className="text-[11px] text-slate-400">{currentUser.subtitle}</p>
              </div>
            </div>
          </div>
        </header>

        {/* Main Workspace */}
        <main className="flex-1 p-4 sm:p-8 max-w-[1240px] w-full mx-auto space-y-6">
          {/* ==================================================================
              DASHBOARD 1: MAHASISWA (GAMBAR 4.4 & 4.5 SDD)
          ================================================================== */}
          {currentUser.role === 'MAHASISWA' && (
            <MahasiswaDashboard
              studentData={studentData}
              gaugeData={gaugeData}
              selectedMilestoneId={selectedMilestoneId}
              setSelectedMilestoneId={setSelectedMilestoneId}
              selectedMilestoneObj={selectedMilestoneObj}
              completedPlansCount={completedPlansCount}
              toggleActionPlan={toggleActionPlan}
              showToastMessage={showToastMessage}
            />
          )}

          {currentUser.role === 'DOSEN_WALI' && (
            <DosenDashboard
              advisees={advisees}
              filteredAdvisees={filteredAdvisees}
              searchQuery={searchQuery}
              setSearchQuery={setSearchQuery}
              statusFilter={statusFilter}
              setStatusFilter={setStatusFilter}
              sortOrder={sortOrder}
              setSortOrder={setSortOrder}
              setDrawerStudent={setDrawerStudent}
              setCounselingStudent={setCounselingStudent}
              counselingLogs={counselingLogs}
              showToastMessage={showToastMessage}
            />
          )}

          {currentUser.role === 'DOSBING_TA' && (
            <DosbingDashboard
              setDrawerStudent={setDrawerStudent}
              setCounselingStudent={setCounselingStudent}
              showToastMessage={showToastMessage}
            />
          )}

          {currentUser.role === 'KAPRODI' && (
            <KaprodiDashboard
              statusDistribution={statusDistribution}
              ktwTrend={ktwTrend}
              ktwSummary={ktwStats}
              escalationMThreshold={escalationMThreshold}
              analyticsUpdatedAt={analyticsUpdatedAt}
              taBottlenecks={taBottlenecks}
              escalations={escalations}
              setEscalationModalItem={setEscalationModalItem}
              setEscalationNote={setEscalationNote}
              showToastMessage={showToastMessage}
            />
          )}

          {currentUser.role === 'SEKRETARIS_PIMPINAN' && (
            <AdminDashboard
              weights={weights}
              setWeights={setWeights}
              totalWeight={totalWeight}
              thresholds={thresholds}
              setThresholds={setThresholds}
              escalationParams={escalationParams}
              setEscalationParams={setEscalationParams}
              handleSaveConfig={handleSaveConfig}
              handleManualScan={handleManualScan}
              isScanning={isScanning}
              auditLogs={auditLogs}
              systemHealth={systemHealth}
              showToastMessage={showToastMessage}
            />
          )}
        </main>
      </div>

      {/* ========================================================================
          DRAWER SLIDE-OVER: DETAIL TRIGGER RISIKO (GAMBAR 4.7 SDD)
      ======================================================================== */}
      {drawerStudent && (
        <div className="fixed inset-0 z-40 flex justify-end bg-slate-900/30 backdrop-blur-[1px]">
          <div className="w-full max-w-md bg-white h-full shadow-2xl p-6 sm:p-7 flex flex-col justify-between overflow-y-auto">
            <div>
              <div className="flex items-start justify-between gap-3 pb-5 border-b border-slate-100">
                <div>
                  <p className="text-[11px] font-bold tracking-wider text-slate-400 uppercase">
                    DETAIL TRIGGER RISIKO
                  </p>
                  <h3 className="text-xl font-bold text-slate-900 mt-0.5">{drawerStudent.nama}</h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {drawerStudent.nim} • Angkatan {drawerStudent.angkatan}
                  </p>
                </div>
                <button
                  onClick={() => setDrawerStudent(null)}
                  className="p-2 text-slate-400 hover:text-slate-700 rounded-xl hover:bg-slate-100 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Score Summary Box */}
              <div className="my-5 p-4 rounded-2xl bg-slate-50 border border-slate-200/70 flex items-center justify-between">
                {drawerStudent.status === 'MERAH' ? (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-rose-100 text-[#C8102E]">
                    <span className="w-2 h-2 rounded-full bg-[#C8102E]" />
                    Status Merah
                  </span>
                ) : drawerStudent.status === 'KUNING' ? (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-amber-100 text-amber-800">
                    <span className="w-2 h-2 rounded-full bg-amber-500" />
                    Status Kuning
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800">
                    <span className="w-2 h-2 rounded-full bg-emerald-500" />
                    Status Hijau
                  </span>
                )}
                <div>
                  <span className="text-2xl font-extrabold text-[#C8102E]">{drawerStudent.skor}</span>
                  <span className="text-xs text-slate-400">/100</span>
                </div>
              </div>

              {/* 4 Trigger Cards */}
              <div className="space-y-3">
                <div className="p-4 rounded-2xl border border-slate-200/80 flex items-start gap-3.5">
                  <div className="w-9 h-9 rounded-xl bg-rose-50 text-[#C8102E] flex items-center justify-center shrink-0">
                    <Activity className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-[11px] font-medium text-slate-400">Riwayat presensi</p>
                    <p className="text-sm font-bold text-slate-900">{drawerStudent.presensi}% kehadiran</p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {drawerStudent.presensi < 75
                        ? 'Di bawah batas minimum 75% (BRL-06)'
                        : 'Memenuhi batas kehadiran minimum'}
                    </p>
                  </div>
                </div>

                <div className="p-4 rounded-2xl border border-slate-200/80 flex items-start gap-3.5">
                  <div className="w-9 h-9 rounded-xl bg-rose-50 text-[#C8102E] flex items-center justify-center shrink-0">
                    <GraduationCap className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-[11px] font-medium text-slate-400">Daftar nilai E</p>
                    <p className="text-sm font-bold text-slate-900">{drawerStudent.nilaiE}</p>
                  </div>
                </div>

                <div className="p-4 rounded-2xl border border-slate-200/80 flex items-start gap-3.5">
                  <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                    <Clock className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-[11px] font-medium text-slate-400">Log bimbingan TA</p>
                    <p className="text-sm font-bold text-slate-900">
                      {drawerStudent.hariTanpaBimbingan} hari tanpa bimbingan
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {drawerStudent.hariTanpaBimbingan > 30
                        ? 'Melewati batas macet 30 hari (BRL-05)'
                        : 'Masih dalam rentang aktif'}
                    </p>
                  </div>
                </div>

                <div className="p-4 rounded-2xl border border-slate-200/80 flex items-start gap-3.5">
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                      drawerStudent.statusUkt === 'LUNAS'
                        ? 'bg-emerald-50 text-emerald-600'
                        : 'bg-amber-50 text-amber-600'
                    }`}
                  >
                    <CreditCard className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-[11px] font-medium text-slate-400">Status UKT (BRL-14)</p>
                    <p className="text-sm font-bold text-slate-900">
                      {drawerStudent.statusUkt === 'LUNAS' ? 'Lunas' : 'Menunggak'}
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {drawerStudent.statusUkt === 'LUNAS'
                        ? 'Tidak ada kendala keuangan'
                        : drawerStudent.memblokirPendaftaran
                        ? 'Memblokir pendaftaran ujian/sidang (BRL-08)'
                        : 'Terdapat tunggakan (tidak memblokir pendaftaran)'}
                    </p>
                  </div>
                </div>

                <div className="p-4 rounded-2xl border border-slate-200/80 flex items-start gap-3.5">
                  <div className="w-9 h-9 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center shrink-0">
                    <Award className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-[11px] font-medium text-slate-400">IPK, TOEFL & Poin SSKM</p>
                    <p className="text-sm font-bold text-slate-900">
                      IPK {drawerStudent.ipk ?? '-'} • TOEFL {drawerStudent.toefl ?? '-'} • SSKM {drawerStudent.sskm ?? 0}/100
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {(drawerStudent.sskm ?? 0) < 100 || (drawerStudent.toefl ?? 0) < 450 || parseFloat(drawerStudent.ipk ?? 4) < 2.75
                        ? 'Ada prasyarat akademik/SSKM di bawah ambang minimum'
                        : 'Seluruh prasyarat IPK, TOEFL, dan SSKM terpenuhi'}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                const target = drawerStudent;
                setDrawerStudent(null);
                setCounselingStudent(target);
              }}
              className="mt-6 w-full py-3.5 px-4 bg-[#C8102E] hover:bg-[#A50D26] text-white text-sm font-semibold rounded-xl flex items-center justify-center gap-2 transition cursor-pointer"
            >
              <MessageSquare className="w-4 h-4" />
              <span>Catat hasil konseling</span>
            </button>
          </div>
        </div>
      )}

      {/* ========================================================================
          MODAL: FORM KONSELING AKADEMIK (GAMBAR 4.8 SDD)
      ======================================================================== */}
      {counselingStudent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-[1px]">
          <div className="w-full max-w-lg bg-white rounded-3xl shadow-2xl p-6 sm:p-8">
            <div className="flex items-start justify-between gap-3 mb-5">
              <div>
                <p className="text-[11px] font-bold tracking-wider text-slate-400 uppercase">
                  {currentUser.role === 'DOSBING_TA' ? 'COUNSELING FORM TA' : 'COUNSELING FORM AKADEMIK'}
                </p>
                <h3 className="text-xl font-bold text-slate-900 mt-0.5">
                {currentUser.role === 'DOSBING_TA' ? 'Catat tindak lanjut konseling TA' : 'Catat konseling akademik'}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  {counselingStudent.nama} • {counselingStudent.nim}
                </p>
              </div>
              <button
                onClick={() => setCounselingStudent(null)}
                className="p-2 text-slate-400 hover:text-slate-700 rounded-xl hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveCounseling} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Tanggal pertemuan
                  </label>
                  <input
                    type="date"
                    value={counselingForm.tanggal}
                    onChange={(e) =>
                      setCounselingForm({ ...counselingForm, tanggal: e.target.value })
                    }
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl focus:outline-none focus:border-[#C8102E]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Target evaluasi
                  </label>
                  <input
                    type="date"
                    value={counselingForm.target}
                    onChange={(e) =>
                      setCounselingForm({ ...counselingForm, target: e.target.value })
                    }
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl focus:outline-none focus:border-[#C8102E]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Catatan kendala
                </label>
                <textarea
                  rows="3"
                  value={counselingForm.kendala}
                  onChange={(e) =>
                    setCounselingForm({ ...counselingForm, kendala: e.target.value })
                  }
                  placeholder="Tuliskan kendala utama mahasiswa..."
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl focus:outline-none focus:border-[#C8102E]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Rekomendasi tindak lanjut
                </label>
                <textarea
                  rows="3"
                  value={counselingForm.rekomendasi}
                  onChange={(e) =>
                    setCounselingForm({ ...counselingForm, rekomendasi: e.target.value })
                  }
                  placeholder="Tuliskan rekomendasi hasil konseling..."
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl focus:outline-none focus:border-[#C8102E]"
                />
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setCounselingStudent(null)}
                  className="px-4 py-2.5 text-xs font-semibold text-slate-600 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 text-xs font-semibold text-white bg-[#C8102E] hover:bg-[#A50D26] rounded-xl cursor-pointer"
                >
                  Simpan ke counseling_log
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================
          MODAL: TINDAK LANJUT ESKALASI KAPRODI (PATCH /escalations/{id})
      ======================================================================== */}
      {escalationModalItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-[1px]">
          <div className="w-full max-w-md bg-white rounded-3xl shadow-2xl p-6 sm:p-7">
            <div className="flex items-start justify-between gap-3 mb-4">
              <div>
                <p className="text-[11px] font-bold tracking-wider text-[#C8102E] uppercase">
                  KEPUTUSAN ESKALASI PRODI
                </p>
                <h3 className="text-lg font-bold text-slate-900 mt-0.5">
                  {escalationModalItem.nama}
                </h3>
                <p className="text-xs text-slate-500">{escalationModalItem.pemicu}</p>
              </div>
              <button
                onClick={() => setEscalationModalItem(null)}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-xl"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleConfirmEscalation} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Tindakan / Kebijakan Khusus Kaprodi
                </label>
                <textarea
                  rows="3"
                  value={escalationNote}
                  onChange={(e) => setEscalationNote(e.target.value)}
                  placeholder="Contoh: Pemanggilan mahasiswa & orang tua, penggantian pembimbing TA, atau dispensasi perpanjangan..."
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl focus:outline-none focus:border-[#C8102E]"
                />
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEscalationModalItem(null)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 border border-slate-200 rounded-xl"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-semibold text-white bg-[#C8102E] hover:bg-[#A50D26] rounded-xl cursor-pointer"
                >
                  Simpan Keputusan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================
          TOAST NOTIFICATION
      ======================================================================== */}
      {toast && (
        <div
          className={`fixed bottom-5 right-5 px-4 py-3 rounded-xl shadow-lg text-xs font-semibold text-white z-50 transition ${
            toast.type === 'error' ? 'bg-red-700' : 'bg-slate-900'
          }`}
        >
          {toast.message}
        </div>
      )}
    </div>
  );
}
