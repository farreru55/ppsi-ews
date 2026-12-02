import { useState } from 'react';
import { Bell } from 'lucide-react';
import { api } from '../api';

const dateLabel = (value) => value ? new Date(value).toLocaleString('id-ID') : 'Waktu tidak tersedia';

export default function NotificationPanel() {
  const [open, setOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const toggle = async () => {
    if (open) {
      setOpen(false);
      return;
    }
    setOpen(true);
    setLoading(true);
    try {
      setNotifications(await api.getNotifications());
      setError('');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative">
      <button onClick={toggle} aria-expanded={open} className="relative rounded-xl border border-slate-200/70 p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800" title="Notifikasi Sistem">
        <Bell className="h-4 w-4" />
        {notifications.length > 0 && <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-[#C8102E]" />}
      </button>
      {open && <section className="absolute right-0 top-12 z-30 w-[min(24rem,90vw)] rounded-xl border bg-white p-4 shadow-xl">
        <h2 className="font-semibold">Notifikasi dari database</h2>
        {loading && <p role="status" className="mt-3 text-sm text-slate-500">Memuat...</p>}
        {error && <p role="alert" className="mt-3 text-sm text-rose-700">{error}</p>}
        {!loading && !error && (notifications.length
          ? <ul className="mt-3 max-h-80 space-y-3 overflow-y-auto">{notifications.map((item) => <li key={item.notif_id} className="border-t pt-3 text-sm"><p>{item.isi_pesan || 'Pesan tidak tersedia'}</p><p className="mt-1 text-xs text-slate-500">{item.jenis} · {item.status_kirim} · {dateLabel(item.waktu_kirim)}</p></li>)}</ul>
          : <p className="mt-3 text-sm text-slate-500">Belum ada notifikasi untuk akun ini.</p>)}
      </section>}
    </div>
  );
}
