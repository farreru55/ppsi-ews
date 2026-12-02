import { useEffect, useMemo, useState } from 'react';
import { Activity, FileText, Lock, MessageSquare, RefreshCw, ShieldCheck } from 'lucide-react';
import { api } from '../api';

const dateLabel = (value) => value ? new Date(value).toLocaleString('id-ID') : 'Tidak tersedia';
const configFields = [
  { parameter: 'BOBOT_TA', label: 'Progres TA', group: 'weight', min: 0, max: 100 },
  { parameter: 'BOBOT_AKADEMIK', label: 'Akademik', group: 'weight', min: 0, max: 100 },
  { parameter: 'BOBOT_SSKM', label: 'SSKM', group: 'weight', min: 0, max: 100 },
  { parameter: 'BOBOT_KEUANGAN', label: 'Keuangan', group: 'weight', min: 0, max: 100 },
  { parameter: 'BATAS_KUNING', label: 'Waspada / Kuning mulai', group: 'threshold', min: 0, max: 100 },
  { parameter: 'BATAS_MERAH', label: 'Red Alert mulai', group: 'threshold', min: 0, max: 100 },
  { parameter: 'N_HARI', label: 'N • Dosen Wali', group: 'escalation', min: 1, max: 30 },
  { parameter: 'M_HARI', label: 'M • Kaprodi', group: 'escalation', min: 1, max: 60 },
  { parameter: 'SCAN_HARI', label: 'Hari scan', group: 'schedule', min: 0, max: 6 },
  { parameter: 'SCAN_JAM', label: 'Jam scan', group: 'schedule', min: 0, max: 23 },
  { parameter: 'SCAN_MENIT', label: 'Menit scan', group: 'schedule', min: 0, max: 59 },
];

const weekdays = [
  { value: '0', label: 'Minggu' },
  { value: '1', label: 'Senin' },
  { value: '2', label: 'Selasa' },
  { value: '3', label: 'Rabu' },
  { value: '4', label: 'Kamis' },
  { value: '5', label: 'Jumat' },
  { value: '6', label: 'Sabtu' },
];

const createMissingConfigDrafts = (configs) => Object.fromEntries(
  configFields
    .filter((field) => !configs.some((item) => (
      item.parameter === field.parameter && (field.group !== 'schedule' || item.prodi_id == null)
    )))
    .map((field) => [field.parameter, '']),
);

export default function AdminDashboard() {
  const [configs, setConfigs] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [serviceHealth, setServiceHealth] = useState(null);
  const [editing, setEditing] = useState({});
  const [draftValues, setDraftValues] = useState({});
  const [newParameter, setNewParameter] = useState('');
  const [newValue, setNewValue] = useState('');
  const [newProdiId, setNewProdiId] = useState('');
  const [loading, setLoading] = useState(true);
  const [scanning, setScanning] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const load = async () => {
    try {
      const [configData, auditData, healthData] = await Promise.all([
        api.getConfig(),
        api.getAuditLogs(50),
        api.health(),
      ]);
      setError('');
      setConfigs(configData);
      setAuditLogs(Array.isArray(auditData) ? auditData : []);
      setServiceHealth(healthData);
      setEditing(Object.fromEntries(configData.map((item) => [item.config_id, String(item.nilai)])));
      setDraftValues(createMissingConfigDrafts(configData));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    Promise.all([api.getConfig(), api.getAuditLogs(50), api.health()])
      .then(([configData, auditData, healthData]) => {
        if (!active) return;
        setConfigs(configData);
        setAuditLogs(Array.isArray(auditData) ? auditData : []);
        setServiceHealth(healthData);
        setEditing(Object.fromEntries(configData.map((item) => [item.config_id, String(item.nilai)])));
        setDraftValues(createMissingConfigDrafts(configData));
      })
      .catch((err) => { if (active) setError(err.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const configFor = (parameter) => configs.find((item) => item.parameter === parameter && item.prodi_id == null)
    || (configFields.find((field) => field.parameter === parameter)?.group === 'schedule'
      ? undefined
      : configs.find((item) => item.parameter === parameter));
  const displayValue = (parameter) => {
    const config = configFor(parameter);
    return config
      ? editing[config.config_id] ?? String(config.nilai)
      : draftValues[parameter] ?? '';
  };
  const updateParameterValue = (parameter, value) => {
    const config = configFor(parameter);
    if (config) {
      setEditing((current) => ({ ...current, [config.config_id]: value }));
    } else {
      setDraftValues((current) => ({ ...current, [parameter]: value }));
    }
  };
  const valueFor = (parameter) => {
    const config = configFor(parameter);
    if (!config) return null;
    const rawValue = editing[config.config_id] ?? String(config.nilai);
    if (rawValue === '') return null;
    const value = Number(rawValue);
    return Number.isFinite(value) ? value : null;
  };
  const parameterValue = (field) => {
    const config = configFor(field.parameter);
    if (config) return valueFor(field.parameter);
    const rawValue = draftValues[field.parameter];
    if (rawValue == null || rawValue === '') return null;
    const value = Number(rawValue);
    return Number.isFinite(value) ? value : null;
  };
  const weights = configFields.filter((field) => field.group === 'weight').map(parameterValue);
  const totalWeight = weights.every((value) => value != null)
    ? weights.reduce((sum, value) => sum + value, 0)
    : null;
  const weightsValid = totalWeight != null && Math.abs(totalWeight - 100) <= 0.001;
  const otherConfigs = useMemo(
    () => configs.filter((item) => !configFields.some((field) => field.parameter === item.parameter)),
    [configs],
  );

  const saveConfig = async (item) => {
    const value = Number(editing[item.config_id]);
    if (!Number.isFinite(value)) {
      setError('Nilai konfigurasi harus berupa angka.');
      return;
    }
    setError('');
    setMessage('');
    try {
      await api.updateConfig({ parameter: item.parameter, nilai: value, prodiId: item.prodi_id });
      setMessage(`Konfigurasi ${item.parameter} tersimpan.`);
      await load();
    } catch (err) {
      setError(err.message);
    }
  };

  const saveAllConfig = async () => {
    const changed = configs
      .filter((item) => String(item.nilai) !== editing[item.config_id])
      .map((item) => ({
        parameter: item.parameter,
        nilai: Number(editing[item.config_id]),
        prodiId: item.prodi_id,
        rawValue: editing[item.config_id],
      }));
    const added = configFields
      .filter((field) => !configFor(field.parameter)
        && draftValues[field.parameter] != null
        && draftValues[field.parameter].trim() !== '')
      .map((field) => ({
        parameter: field.parameter,
        nilai: Number(draftValues[field.parameter]),
        prodiId: null,
        rawValue: draftValues[field.parameter],
      }));
    const updates = [...changed, ...added];
    const invalid = updates.find((item) => {
      const field = configFields.find((candidate) => candidate.parameter === item.parameter);
      return item.rawValue == null
        || String(item.rawValue).trim() === ''
        || !Number.isFinite(item.nilai)
        || (field && (item.nilai < field.min || item.nilai > field.max));
    });
    if (invalid) {
      const field = configFields.find((candidate) => candidate.parameter === invalid.parameter);
      setError(field
        ? `Nilai ${field.label} harus berupa angka antara ${field.min} dan ${field.max}.`
        : `Nilai ${invalid.parameter} harus berupa angka.`);
      return;
    }
    const plannedValue = (parameter) => {
      const field = configFields.find((candidate) => candidate.parameter === parameter);
      return field ? parameterValue(field) : null;
    };
    const plannedWeights = configFields
      .filter((field) => field.group === 'weight')
      .map((field) => {
        const config = configFor(field.parameter);
        const draft = draftValues[field.parameter];
        if (!config && draft != null && draft.trim() !== '') return Number(draft);
        if (!config) return null;
        const update = changed.find((item) => item.parameter === field.parameter && item.prodiId === config.prodi_id);
        return update ? update.nilai : Number(config.nilai);
      });
    if (updates.some((item) => configFields.find((field) => field.parameter === item.parameter)?.group === 'weight')
      && plannedWeights.every((value) => value != null)
      && Math.abs(plannedWeights.reduce((sum, value) => sum + value, 0) - 100) > 0.001) {
      setError('Total bobot empat pilar harus tepat 100%.');
      return;
    }
    const yellowThreshold = plannedValue('BATAS_KUNING');
    const redThreshold = plannedValue('BATAS_MERAH');
    const thresholdChanged = updates.some((item) => ['BATAS_KUNING', 'BATAS_MERAH'].includes(item.parameter));
    if (thresholdChanged && yellowThreshold != null && redThreshold != null && redThreshold <= yellowThreshold) {
      setError('Ambang Red Alert harus lebih besar daripada ambang Kuning.');
      return;
    }
    setSaving(true);
    setError('');
    setMessage('');
    try {
      for (const item of updates) {
        await api.updateConfig({
          parameter: item.parameter,
          nilai: item.nilai,
          prodiId: item.prodiId,
        });
      }
      setMessage(updates.length ? 'Aturan berhasil disimpan.' : 'Tidak ada perubahan aturan untuk disimpan.');
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const addConfig = async (event) => {
    event.preventDefault();
    const value = Number(newValue);
    if (!newParameter.trim() || newValue === '' || !Number.isFinite(value)) {
      setError('Parameter dan nilai numerik wajib diisi.');
      return;
    }
    setError('');
    setMessage('');
    try {
      await api.updateConfig({
        parameter: newParameter.trim(),
        nilai: value,
        prodiId: newProdiId ? Number(newProdiId) : null,
      });
      setNewParameter('');
      setNewValue('');
      setNewProdiId('');
      setMessage('Aturan berhasil ditambahkan.');
      await load();
    } catch (err) {
      setError(err.message);
    }
  };

  const runScan = async () => {
    setScanning(true);
    setError('');
    setMessage('');
    try {
      const result = await api.triggerScan();
      setMessage(`Pemindaian ${result.status || 'diproses'}: ${result.jmlMahasiswa ?? 'jumlah belum dikembalikan'} mahasiswa.`);
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setScanning(false);
    }
  };

  if (loading) return <p role="status">Memuat konfigurasi dan audit...</p>;

  const renderSlider = (field) => {
    const config = configFor(field.parameter);
    const value = parameterValue(field);
    return (
      <div key={field.parameter}>
        <div className="flex justify-between gap-3 text-xs font-semibold mb-1.5">
          <span className="text-slate-700">{field.label}</span>
          <span className="text-[#C8102E]">{value == null ? 'Belum diatur' : `${value}${field.group === 'weight' ? '%' : ''}`}</span>
        </div>
        {config ? (
          <input
            type="range"
            min={field.min}
            max={field.max}
            step="1"
            value={value ?? field.min}
            onChange={(event) => setEditing((current) => ({ ...current, [config.config_id]: event.target.value }))}
            className="w-full accent-[#C8102E] cursor-pointer"
            aria-label={field.label}
          />
        ) : (
          <label className="flex items-center gap-2">
            <input
              type="number"
              min={field.min}
              max={field.max}
              step="1"
              value={draftValues[field.parameter] ?? ''}
              onChange={(event) => setDraftValues((current) => ({ ...current, [field.parameter]: event.target.value }))}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-800 focus:border-[#C8102E] focus:outline-none focus:ring-2 focus:ring-[#C8102E]/15"
              aria-label={field.label}
              placeholder={`Atur ${field.label.toLowerCase()}`}
            />
            {field.group === 'weight' && <span className="text-xs text-slate-500">%</span>}
          </label>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {error && <p role="alert" className="rounded-xl border border-rose-100 bg-rose-50 px-4 py-3 text-xs text-rose-800">{error}</p>}
      {message && <p role="status" className="rounded-xl border border-emerald-100 bg-emerald-50 px-4 py-3 text-xs text-emerald-800">{message}</p>}

      <div id="sec-config" className="flex flex-wrap items-end justify-between gap-4 scroll-mt-24">
        <div>
          <p className="text-[11px] font-bold tracking-[0.16em] text-[#C8102E] uppercase mb-1">RULE CONFIGURATION</p>
          <h1 className="text-2xl sm:text-[28px] font-bold text-slate-900 tracking-tight">Parameter Early Warning System</h1>
        </div>
        <div className="flex items-center gap-2.5">
          <span className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold ${weightsValid ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-[#C8102E]'}`}>
            <span className={`w-1.5 h-1.5 rounded-full ${weightsValid ? 'bg-emerald-500' : 'bg-[#C8102E]'}`} />
            Total bobot {totalWeight == null ? 'belum lengkap' : `${totalWeight}%`}
          </span>
          <button type="button" onClick={runScan} disabled={scanning} className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl transition cursor-pointer disabled:opacity-50">
            <RefreshCw className={`w-3.5 h-3.5 ${scanning ? 'animate-spin' : ''}`} />{scanning ? 'Memindai...' : 'Pindai Manual'}
          </button>
          <button type="button" onClick={saveAllConfig} disabled={saving} className="px-4 py-2 text-xs font-semibold text-white bg-[#C8102E] hover:bg-[#A50D26] rounded-xl transition cursor-pointer disabled:opacity-50">
            {saving ? 'Menyimpan...' : 'Simpan Aturan'}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <section className="bg-white rounded-3xl border border-slate-200/80 p-6 shadow-xs space-y-4">
          <h2 className="text-base font-bold text-slate-900">Bobot pilar risiko</h2>
          {configFields.filter((field) => field.group === 'weight').map(renderSlider)}
        </section>
        <section className="bg-white rounded-3xl border border-slate-200/80 p-6 shadow-xs space-y-4">
          <h2 className="text-base font-bold text-slate-900">Threshold klasifikasi</h2>
          {configFields.filter((field) => field.group === 'threshold').map(renderSlider)}
          <div className="pt-1 space-y-2">
            <p className="block text-xs font-semibold text-slate-700 mb-1.5">Jadwal scan otomatis</p>
            <div className="grid grid-cols-[1.4fr_1fr_1fr] gap-2">
              <label className="grid gap-1 text-[10px] font-semibold text-slate-500">
                Hari
                <select
                  value={displayValue('SCAN_HARI')}
                  onChange={(event) => updateParameterValue('SCAN_HARI', event.target.value)}
                  className="min-w-0 rounded-lg border border-slate-200 bg-white px-2 py-2 text-xs text-slate-800 focus:border-[#C8102E] focus:outline-none focus:ring-2 focus:ring-[#C8102E]/15"
                  aria-label="Hari scan otomatis"
                >
                  <option value="">Pilih hari</option>
                  {weekdays.map((day) => <option key={day.value} value={day.value}>{day.label}</option>)}
                </select>
              </label>
              <label className="grid gap-1 text-[10px] font-semibold text-slate-500">
                Jam
                <input type="number" min="0" max="23" step="1" value={displayValue('SCAN_JAM')} onChange={(event) => updateParameterValue('SCAN_JAM', event.target.value)} placeholder="00-23" className="min-w-0 w-full rounded-lg border border-slate-200 px-2 py-2 text-xs text-slate-800 focus:border-[#C8102E] focus:outline-none focus:ring-2 focus:ring-[#C8102E]/15" aria-label="Jam scan otomatis" />
              </label>
              <label className="grid gap-1 text-[10px] font-semibold text-slate-500">
                Menit
                <input type="number" min="0" max="59" step="1" value={displayValue('SCAN_MENIT')} onChange={(event) => updateParameterValue('SCAN_MENIT', event.target.value)} placeholder="00-59" className="min-w-0 w-full rounded-lg border border-slate-200 px-2 py-2 text-xs text-slate-800 focus:border-[#C8102E] focus:outline-none focus:ring-2 focus:ring-[#C8102E]/15" aria-label="Menit scan otomatis" />
              </label>
            </div>
            <p className="text-[11px] text-slate-400">
              {configFields.filter((field) => field.group === 'schedule').every((field) => parameterValue(field) != null)
                ? 'Waktu mengikuti zona waktu server.'
                : 'Lengkapi hari, jam, dan menit untuk mengaktifkan jadwal otomatis.'}
            </p>
          </div>
        </section>
        <section className="bg-white rounded-3xl border border-slate-200/80 p-6 shadow-xs flex flex-col justify-between">
          <div className="space-y-4">
            <h2 className="text-base font-bold text-slate-900">Parameter eskalasi</h2>
            {configFields.filter((field) => field.group === 'escalation').map((field) => {
              const value = displayValue(field.parameter);
              return (
                <div key={field.parameter} className="flex items-center justify-between gap-3 p-3.5 rounded-2xl border border-slate-200/80">
                  <div><p className="text-xs font-bold text-slate-800">{field.label}</p><p className="text-[11px] text-slate-400">{field.parameter === 'N_HARI' ? 'Batas respons awal' : 'Eskalasi kasus lanjutan'}</p></div>
                  <div className="flex items-center gap-2">
                    <input type="number" min={field.min} max={field.max} step="1" value={value} onChange={(event) => updateParameterValue(field.parameter, event.target.value)} className="w-20 px-2 py-1.5 text-center text-sm font-bold border border-slate-200 rounded-lg focus:border-[#C8102E] focus:outline-none focus:ring-2 focus:ring-[#C8102E]/15" aria-label={field.label} />
                    <span className="text-xs text-slate-500">hari</span>
                  </div>
                </div>
              );
            })}
          </div>
          <div className="mt-4 p-3.5 rounded-2xl bg-rose-50/70 border border-rose-100 flex items-start gap-2.5 text-[11px] text-[#C8102E]">
            <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5" /><span>Perubahan parameter dicatat pada audit_log.</span>
          </div>
        </section>
      </div>

      <details className="bg-white rounded-2xl border border-slate-200/80 p-5">
        <summary className="cursor-pointer text-sm font-bold text-slate-800">Aturan lain di database ({otherConfigs.length})</summary>
        {otherConfigs.length ? (
          <div className="overflow-x-auto mt-4">
            <table className="w-full text-left border-collapse">
              <thead><tr className="border-b border-slate-100 text-[11px] font-bold tracking-wider text-slate-400 uppercase"><th className="pb-3 pr-4">PARAMETER</th><th className="pb-3 px-4">PRODI</th><th className="pb-3 px-4">NILAI</th><th className="pb-3 pl-4 text-right">AKSI</th></tr></thead>
              <tbody className="divide-y divide-slate-100 text-xs sm:text-sm">
                {otherConfigs.map((item) => (
                  <tr key={item.config_id}>
                    <td className="py-3 pr-4 font-bold text-slate-800">{item.parameter}</td>
                    <td className="py-3 px-4 text-slate-500">{item.prodi_id ?? 'Global'}</td>
                    <td className="py-3 px-4"><input type="number" step="any" value={editing[item.config_id] ?? ''} onChange={(event) => setEditing((current) => ({ ...current, [item.config_id]: event.target.value }))} className="w-32 rounded-lg border px-2 py-1" /></td>
                    <td className="py-3 pl-4 text-right"><button onClick={() => saveConfig(item)} className="rounded-lg border px-3 py-1.5">Simpan</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <p className="mt-3 text-xs text-slate-500">Tidak ada parameter tambahan dalam database.</p>}
        <form onSubmit={addConfig} className="mt-5 grid gap-3 border-t pt-4 sm:grid-cols-[1fr_12rem_12rem_auto]">
          <label className="grid gap-1 text-xs font-semibold text-slate-700">Parameter<input required value={newParameter} onChange={(event) => setNewParameter(event.target.value)} className="rounded-lg border px-3 py-2 font-normal" /></label>
          <label className="grid gap-1 text-xs font-semibold text-slate-700">Nilai dari kebijakan<input required type="number" step="any" value={newValue} onChange={(event) => setNewValue(event.target.value)} className="rounded-lg border px-3 py-2 font-normal" /></label>
          <label className="grid gap-1 text-xs font-semibold text-slate-700">ID prodi (kosong = global)<input type="number" value={newProdiId} onChange={(event) => setNewProdiId(event.target.value)} className="rounded-lg border px-3 py-2 font-normal" /></label>
          <button className="self-end rounded-lg border px-3 py-2 text-xs font-semibold">Tambah aturan</button>
        </form>
      </details>

      <section id="sec-audit" className="grid grid-cols-1 md:grid-cols-3 gap-4 scroll-mt-24">
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 flex items-center justify-between shadow-2xs">
          <div className="flex items-center gap-3"><div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center"><Activity className="w-5 h-5" /></div><div><p className="text-sm font-bold text-slate-800">Backend API</p><p className="text-xs text-slate-400">{serviceHealth?.service || 'Status layanan tidak tersedia'}</p></div></div>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-600"><span className="w-1.5 h-1.5 rounded-full bg-slate-400" />{serviceHealth?.status || 'Tidak diketahui'}</span>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 flex items-center justify-between shadow-2xs">
          <div className="flex items-center gap-3"><div className="w-10 h-10 rounded-xl bg-slate-50 text-slate-500 flex items-center justify-center"><MessageSquare className="w-5 h-5" /></div><div><p className="text-sm font-bold text-slate-800">WhatsApp API</p><p className="text-xs text-slate-400">Status integrasi tidak tersedia</p></div></div>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-600">Tidak diketahui</span>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 flex items-center justify-between shadow-2xs">
          <div className="flex items-center gap-3"><div className="w-10 h-10 rounded-xl bg-slate-50 text-slate-500 flex items-center justify-center"><FileText className="w-5 h-5" /></div><div><p className="text-sm font-bold text-slate-800">Email API (SMTP)</p><p className="text-xs text-slate-400">Status integrasi tidak tersedia</p></div></div>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-600">Tidak diketahui</span>
        </div>
      </section>

      <section className="bg-white rounded-3xl border border-slate-200/80 p-6 sm:p-7 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
          <div><p className="text-[11px] font-bold tracking-wider text-slate-400 uppercase">SYSTEM HEALTH & AUDIT LOG</p><h2 className="text-lg font-bold text-slate-900">Rekam jejak append-only</h2></div>
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-400"><Lock className="w-3.5 h-3.5" />Tidak dapat dihapus</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead><tr className="border-b border-slate-100 text-[11px] font-bold tracking-wider text-slate-400 uppercase"><th className="pb-3 pr-4">WAKTU</th><th className="pb-3 px-4">KATEGORI</th><th className="pb-3 px-4">AKTIVITAS</th><th className="pb-3 px-4">KANAL / AKTOR</th><th className="pb-3 pl-4 text-right">STATUS</th></tr></thead>
            <tbody className="divide-y divide-slate-100 text-xs sm:text-sm">
              {auditLogs.map((log) => (
                <tr key={log.audit_id} className="hover:bg-slate-50/70 transition">
                  <td className="py-3.5 pr-4 text-slate-500 whitespace-nowrap">{dateLabel(log.waktu)}</td>
                  <td className="py-3.5 px-4 font-bold text-slate-800">{log.nama_tabel === 'config_rule' ? 'Konfigurasi' : log.aksi?.includes('SCAN') ? 'Pemindaian' : 'Sistem'}</td>
                  <td className="py-3.5 px-4 text-slate-600">{log.aksi}{log.record_id ? ` #${log.record_id}` : ''}</td>
                  <td className="py-3.5 px-4 text-slate-500">{log.username || 'Sistem'}</td>
                  <td className="py-3.5 pl-4 text-right"><span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700"><span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />Tercatat</span></td>
                </tr>
              ))}
            </tbody>
          </table>
          {!auditLogs.length && <p className="py-4 text-sm text-slate-500">Belum ada audit log di database.</p>}
        </div>
      </section>
    </div>
  );
}
