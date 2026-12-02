import { useEffect, useState } from 'react';
import {
  Activity,
  Bell,
  BookOpen,
  CheckCircle2,
  FileText,
  LogOut,
  Search,
  ShieldCheck,
  Sliders,
  TrendingUp,
  Users,
} from 'lucide-react';
import { api, clearTokens, getAccessToken } from './api';
import StudentDashboard from './pages/StudentDashboard';
import AdvisorDashboard from './pages/AdvisorDashboard';
import ProgramDashboard from './pages/ProgramDashboard';
import AdminDashboard from './pages/AdminDashboard';
import NotificationPanel from './pages/NotificationPanel';

function mapUser(user) {
  const roles = user?.roles || [];
  const name = user?.fullName || user?.nama || user?.username || 'Pengguna';
  const initials = name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('') || 'EW';

  if (roles.includes('ADMIN')) {
    return { ...user, role: 'ADMIN', roleLabel: 'Administrator & Pimpinan', name, subtitle: 'Administrator Sistem', initials };
  }
  if (roles.includes('KAPRODI') || roles.includes('KOORD_TA')) {
    return {
      ...user,
      role: 'KAPRODI',
      roleLabel: 'Kaprodi & Koordinator TA',
      name,
      subtitle: roles.includes('KAPRODI') ? 'Kaprodi • S1 SI' : 'Koordinator TA',
      initials,
    };
  }
  if (roles.includes('DOSEN_WALI') || roles.includes('DOSBING_TA')) {
    return { ...user, role: 'DOSEN', roleLabel: 'Dosen Wali & Dosbing', name, subtitle: 'DPA & Dosbing TA', initials };
  }
  if (roles.includes('MAHASISWA')) {
    return {
      ...user,
      role: 'MAHASISWA',
      roleLabel: 'Mahasiswa',
      name,
      subtitle: `Mahasiswa • ${user.nim || user.username || ''}`,
      initials,
    };
  }
  return null;
}

function UndikaLogo() {
  return (
    <div className="flex items-center select-none">
      <img src="/logo-undika.png" alt="Logo Universitas Dinamika" className="h-9 w-auto object-contain" />
    </div>
  );
}

const navMenusByRole = {
  MAHASISWA: [
    { id: 'status', label: 'Status Risiko', icon: ShieldCheck, sectionId: 'sec-status' },
    { id: 'faktor', label: 'Faktor Risiko', icon: TrendingUp, sectionId: 'sec-faktor' },
    { id: 'milestone', label: 'Milestone TA', icon: BookOpen, sectionId: 'sec-milestone' },
    { id: 'action', label: 'Action Plan', icon: CheckCircle2, sectionId: 'sec-action' },
  ],
  DOSEN: [
    { id: 'matriks', label: 'Matriks & Tindak Lanjut', icon: Users, sectionId: 'sec-matriks' },
    { id: 'riwayat-konseling', label: 'Riwayat Konseling', icon: FileText, sectionId: 'sec-konseling' },
  ],
  KAPRODI: [
    { id: 'health', label: 'Health KTW', icon: TrendingUp, sectionId: 'sec-health' },
    { id: 'bottleneck', label: 'Bottleneck TA', icon: BookOpen, sectionId: 'sec-bottleneck' },
    { id: 'eskalasi', label: 'Antrean Eskalasi', icon: Bell, sectionId: 'sec-eskalasi' },
  ],
  ADMIN: [
    { id: 'config', label: 'Konfigurasi Aturan', icon: Sliders, sectionId: 'sec-config' },
    { id: 'audit', label: 'Health & Audit Log', icon: Activity, sectionId: 'sec-audit' },
  ],
};

const defaultNavByRole = {
  MAHASISWA: 'status',
  DOSEN: 'matriks',
  KAPRODI: 'health',
  ADMIN: 'config',
};

export default function App() {
  const [currentUser, setCurrentUser] = useState(null);
  const [loginInput, setLoginInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loginError, setLoginError] = useState('');
  const [loading, setLoading] = useState(Boolean(getAccessToken()));
  const [activeNav, setActiveNav] = useState('status');

  useEffect(() => {
    if (!getAccessToken()) return undefined;
    let active = true;
    api.me()
      .then((user) => {
        if (!active) return;
        const mapped = mapUser(user);
        setCurrentUser(mapped);
        if (mapped) setActiveNav(defaultNavByRole[mapped.role]);
      })
      .catch((error) => {
        if (!active) return;
        clearTokens();
        setLoginError(error.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, []);

  const handleLogin = async (event) => {
    event.preventDefault();
    setLoginError('');
    setLoading(true);
    try {
      const result = await api.login(loginInput.trim(), passwordInput);
      const mapped = mapUser(result.user);
      if (!mapped) {
        clearTokens();
        throw new Error('Akun tidak memiliki peran yang dikenali.');
      }
      setCurrentUser(mapped);
      setActiveNav(defaultNavByRole[mapped.role]);
      setPasswordInput('');
    } catch (error) {
      setLoginError(error.message || 'Login gagal. Pastikan server backend berjalan.');
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    clearTokens();
    setCurrentUser(null);
    setLoginInput('');
    setPasswordInput('');
    setLoginError('');
  };

  if (loading && !currentUser) {
    return <main className="p-8 text-center" role="status">Memeriksa sesi...</main>;
  }

  if (!currentUser) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-rose-50/80 via-slate-50 to-slate-100 flex flex-col items-center justify-center p-4 font-sans text-slate-800">
        <div className="w-full max-w-[440px] bg-white rounded-3xl shadow-xl shadow-slate-200/70 border border-slate-100 p-8 sm:p-10">
          <div className="flex justify-center mb-6">
            <img src="/logo-undika.png" alt="Logo Universitas Dinamika" className="h-12 w-auto object-contain" />
          </div>
          <div className="text-center mb-7">
            <p className="text-[11px] font-bold tracking-[0.2em] text-[#C8102E] uppercase mb-1.5">EARLY WARNING SYSTEM</p>
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Masuk ke akun Anda</h1>
          </div>
          <form onSubmit={handleLogin} className="space-y-5">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-2">Username / NIM</label>
              <div className="relative">
                <span className="absolute inset-y-0 left-3.5 flex items-center text-slate-400"><Users className="w-4 h-4" /></span>
                <input required autoComplete="username" value={loginInput} onChange={(event) => setLoginInput(event.target.value)} placeholder="Username atau NIM terdaftar" className="w-full pl-10 pr-4 py-3 text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#C8102E]/20 focus:border-[#C8102E] transition" />
              </div>
            </div>
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="block text-xs font-semibold text-slate-700">Kata sandi</label>
                <span className="text-xs font-semibold text-[#C8102E]">Hubungi Helpdesk IT untuk reset SSO</span>
              </div>
              <div className="relative">
                <span className="absolute inset-y-0 left-3.5 flex items-center text-slate-400"><ShieldCheck className="w-4 h-4" /></span>
                <input required autoComplete="current-password" type={showPassword ? 'text' : 'password'} value={passwordInput} onChange={(event) => setPasswordInput(event.target.value)} placeholder="Masukkan kata sandi" className="w-full pl-10 pr-20 py-3 text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#C8102E]/20 focus:border-[#C8102E] transition" />
                <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute inset-y-0 right-3.5 flex items-center text-xs font-medium text-slate-500 hover:text-slate-800">{showPassword ? 'Sembunyi' : 'Lihat'}</button>
              </div>
            </div>
            {loginError && <p role="alert" className="text-xs text-red-600 bg-red-50 border border-red-100 px-3 py-2 rounded-lg">{loginError}</p>}
            <button type="submit" disabled={loading} className="w-full py-3.5 px-4 bg-[#C8102E] hover:bg-[#A50D26] text-white text-sm font-semibold rounded-xl shadow-md shadow-red-600/20 flex items-center justify-center gap-2 transition cursor-pointer disabled:opacity-50">
              <span>{loading ? 'Memproses...' : 'Masuk'}</span><span aria-hidden="true">→</span>
            </button>
          </form>
        </div>
        <p className="mt-6 text-xs text-slate-400">Prodi S1 Sistem Informasi • Universitas Dinamika © 2026</p>
      </div>
    );
  }

  const currentNavMenus = navMenusByRole[currentUser.role] || [];
  const handleNavClick = (menu) => {
    setActiveNav(menu.id);
    document.getElementById(menu.sectionId)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };
  const dashboardByRole = {
    MAHASISWA: <StudentDashboard user={currentUser} />,
    DOSEN: <AdvisorDashboard user={currentUser} />,
    KAPRODI: <ProgramDashboard user={currentUser} />,
    ADMIN: <AdminDashboard user={currentUser} />,
  };

  return (
    <div className="min-h-screen bg-[#F8F9FA] flex flex-col lg:flex-row font-sans text-slate-800">
      <aside className="w-full lg:w-[250px] bg-white border-b lg:border-b-0 lg:border-r border-slate-200/80 flex flex-col justify-between shrink-0 lg:sticky lg:top-0 lg:h-screen z-20">
        <div>
          <div className="px-6 py-5 border-b border-slate-100 flex items-center justify-between">
            <UndikaLogo />
            <button onClick={handleLogout} className="lg:hidden text-xs font-medium text-slate-500 hover:text-[#C8102E] flex items-center gap-1"><LogOut className="w-4 h-4" />Keluar</button>
          </div>
          <div className="p-4">
            <div className="bg-slate-50 border border-slate-200/70 rounded-xl px-4 py-3">
              <p className="text-[10px] font-bold tracking-wider text-slate-400 uppercase mb-0.5">MODE AKSES</p>
              <p className="text-sm font-bold text-slate-800">{currentUser.roleLabel}</p>
            </div>
          </div>
          <div className="px-3 pb-4">
            <p className="px-3 text-[10px] font-bold tracking-wider text-slate-400 uppercase mb-2">MODUL DASHBOARD</p>
            <nav className="flex lg:flex-col gap-1 overflow-x-auto pb-1 lg:pb-0">
              {currentNavMenus.map((menu) => {
                const Icon = menu.icon;
                const isActive = activeNav === menu.id;
                return (
                  <button key={menu.id} onClick={() => handleNavClick(menu)} className={`relative flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition whitespace-nowrap cursor-pointer ${isActive ? 'bg-rose-50/90 text-[#C8102E] font-semibold' : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'}`}>
                    {isActive && <span className="hidden lg:block absolute left-0 top-2 bottom-2 w-1 bg-[#C8102E] rounded-r-full" />}
                    <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-[#C8102E]' : 'text-slate-400'}`} /><span>{menu.label}</span>
                  </button>
                );
              })}
            </nav>
          </div>
        </div>
        <div className="hidden lg:block p-4 border-t border-slate-100">
          <button onClick={handleLogout} className="w-full flex items-center gap-2.5 px-3.5 py-2.5 text-sm font-medium text-slate-600 hover:text-[#C8102E] hover:bg-rose-50/60 rounded-xl transition cursor-pointer"><LogOut className="w-4 h-4" /><span>Keluar</span></button>
        </div>
      </aside>
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 bg-white/90 backdrop-blur border-b border-slate-200/80 px-4 sm:px-8 flex items-center justify-between sticky top-0 z-10">
          <div className="flex items-center gap-2.5 text-slate-400 text-sm"><Search className="w-4 h-4" /><span className="truncate">Early Warning System Kelulusan Mahasiswa</span></div>
          <div className="flex items-center gap-3 sm:gap-4">
            <NotificationPanel />
            <div className="flex items-center gap-3 pl-1">
              <div className="w-9 h-9 rounded-xl bg-[#B91C1C] text-white font-bold text-xs flex items-center justify-center shadow-sm">{currentUser.initials}</div>
              <div className="hidden sm:block leading-tight"><p className="text-sm font-bold text-slate-800">{currentUser.name}</p><p className="text-[11px] text-slate-400">{currentUser.subtitle}</p></div>
            </div>
          </div>
        </header>
        <main className="flex-1 p-4 sm:p-8 max-w-[1240px] w-full mx-auto space-y-6">{dashboardByRole[currentUser.role]}</main>
      </div>
    </div>
  );
}
