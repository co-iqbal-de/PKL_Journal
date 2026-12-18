import { useEffect, useRef, useState } from 'react';
import { Download, ShieldCheck, TriangleAlert, Trash2, Upload } from 'lucide-react';
import { useActivities, useAttendance, useSettings } from '../hooks';
import { setSetting, wipeAll } from '../lib/store';
import { applyImport, exportBackup, validateBackup } from '../lib/backup';
import { fmtDate, fmtStamp } from '../lib/date';
import { Button, Confirm, Field, Loading, Modal, Notice, PageHeader, cx, inputCls, useToast } from '../components/ui';

const Section = ({ title, children }) => (
  <section className="border-t border-line py-7 first:border-t-0 first:pt-0">
    <h2 className="font-serif text-2xl text-ink">{title}</h2>
    <div className="mt-4 space-y-4">{children}</div>
  </section>
);

export default function SettingsPage() {
  const settings = useSettings(), att = useAttendance(), acts = useActivities();
  const { guard, notify } = useToast();
  const fileRef = useRef(null);
  const [pending, setPending] = useState(null); // {name, result}
  const [mode, setMode] = useState('merge');
  const [confirmReplace, setConfirmReplace] = useState(false);
  const [wipe, setWipe] = useState(false);
  const [wipeText, setWipeText] = useState('');
  const [store, setStore] = useState({ persisted: null, usage: null });

  useEffect(() => {
    (async () => {
      const persisted = await navigator.storage?.persisted?.();
      const est = await navigator.storage?.estimate?.();
      setStore({ persisted: persisted ?? null, usage: est?.usage ?? null });
    })();
  }, []);

  if (!settings || !att || !acts) return <Loading />;

  const pick = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    let raw;
    try { raw = JSON.parse(await file.text()); } catch { return notify('File tidak bisa dibaca sebagai JSON.', 'error'); }
    const result = validateBackup(raw);
    if (!result.ok) return setPending({ name: file.name, result });
    setMode('merge');
    setPending({ name: file.name, result });
  };

  const doImport = async () => {
    const res = await guard(() => applyImport(pending.result.clean, mode));
    setConfirmReplace(false);
    if (!res.ok) return;
    setPending(null);
    const s = res.value;
    notify(mode === 'replace' ? 'Data lokal diganti dengan isi backup.' : `Digabungkan: ${s.added} baru, ${s.updated} diperbarui, ${s.skipped} dilewati.`);
  };

  const persist = async () => {
    const ok = await navigator.storage?.persist?.();
    setStore((s) => ({ ...s, persisted: !!ok }));
    notify(ok ? 'Penyimpanan ditandai persisten.' : 'Browser belum memberikan status persisten. Backup tetap disarankan.', ok ? 'ok' : 'error');
  };

  const sum = pending?.result.ok ? pending.result.summary : null;

  return (
    <div className="max-w-3xl">
      <PageHeader title="Pengaturan" lead="Kelola backup, penyimpanan, dan preferensi laporan." />

      <Section title="Cadangan data">
        <Notice icon={TriangleAlert} tone="warn">
          Seluruh catatan hanya ada di browser dan perangkat ini. Menghapus data browser, memakai perangkat lain, atau mencopot browser dapat menghilangkan catatan PKL. Simpan file backup di tempat aman.
        </Notice>
        <div className="flex flex-wrap items-center gap-3">
          <Button icon={Download} onClick={() => guard(exportBackup, 'Backup diunduh. Data Anda tidak dihapus.')}>Ekspor backup (JSON)</Button>
          <Button variant="outline" icon={Upload} onClick={() => fileRef.current?.click()}>Impor backup</Button>
          <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" onChange={pick} aria-label="Pilih file backup" />
        </div>
        <p className="text-sm text-mute">
          {settings.lastBackupAt ? `Backup terakhir: ${fmtStamp(settings.lastBackupAt)}.` : 'Belum pernah backup.'} Saat ini ada {att.length} catatan absensi dan {acts.length} kegiatan.
        </p>
      </Section>

      <Section title="Penyimpanan di perangkat">
        <p className="text-sm leading-relaxed text-mute">
          Data disimpan di IndexedDB browser. {store.usage != null && `Pemakaian situs ini sekitar ${(store.usage / 1024).toFixed(0)} KB. `}
          Status: {store.persisted === null ? 'tidak dapat diperiksa di browser ini' : store.persisted ? 'persisten, tidak dibersihkan otomatis saat ruang menipis' : 'standar, browser boleh membersihkan saat ruang penyimpanan menipis'}.
        </p>
        {store.persisted === false && <Button variant="outline" icon={ShieldCheck} onClick={persist}>Minta penyimpanan persisten</Button>}
      </Section>

      <Section title="Preferensi laporan">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Kota untuk baris tanda tangan" hint="Contoh: Surakarta. Tampil di atas tanggal cetak.">
            <input className={inputCls} defaultValue={settings.city} onBlur={(e) => e.target.value.trim() !== settings.city && guard(() => setSetting('city', e.target.value.trim()), 'Preferensi disimpan.')} />
          </Field>
          <Field label="Pengingat backup" hint="Muncul di Beranda bila backup sudah lama.">
            <select className={inputCls} value={settings.reminderDays} onChange={(e) => guard(() => setSetting('reminderDays', Number(e.target.value)), 'Preferensi disimpan.')}>
              <option value={7}>Setelah 7 hari</option><option value={14}>Setelah 14 hari</option><option value={30}>Setelah 30 hari</option><option value={0}>Nonaktif</option>
            </select>
          </Field>
        </div>
      </Section>

      <Section title="Privasi dan waktu">
        <p className="text-sm leading-relaxed text-mute">
          Aplikasi ini tidak memakai akun, server, atau layanan database. Identitas, absensi, dan kegiatan tidak dikirim ke layanan eksternal. Waktu check in dan check out diambil dari jam perangkat Anda sehingga tidak terverifikasi oleh server.
        </p>
      </Section>

      <Section title="Hapus semua data">
        <p className="text-sm leading-relaxed text-mute">Menghapus profil, absensi, kegiatan, dan pengaturan dari browser ini secara permanen. Buat backup dulu bila ragu.</p>
        <Button variant="danger" icon={Trash2} onClick={() => { setWipeText(''); setWipe(true); }}>Hapus semua data lokal</Button>
      </Section>

      {pending && !confirmReplace && (
        <Modal title="Impor backup" wide onClose={() => setPending(null)}
          footer={sum ? <><Button variant="outline" onClick={() => setPending(null)}>Batal</Button><Button onClick={() => (mode === 'replace' ? setConfirmReplace(true) : doImport())}>{mode === 'replace' ? 'Lanjut ganti data' : 'Gabungkan data'}</Button></> : <Button variant="outline" onClick={() => setPending(null)}>Tutup</Button>}>
          <p className="mb-3 text-sm text-mute">File: {pending.name}</p>
          {!sum ? (
            <div role="alert" className="space-y-2 text-sm text-ink">
              <p>File ini tidak bisa diimpor. Data Anda tidak diubah.</p>
              <ul className="list-disc space-y-1 pl-5 text-mute">{pending.result.errors.map((e) => <li key={e}>{e}</li>)}</ul>
            </div>
          ) : (
            <div className="space-y-5">
              <dl className="grid grid-cols-2 gap-x-6 gap-y-3 text-sm">
                <div><dt className="text-xs text-mute">Pemilik</dt><dd className="text-ink">{sum.name || '-'}</dd></div>
                <div><dt className="text-xs text-mute">Dibuat</dt><dd className="text-ink">{sum.exportedAt ? fmtStamp(sum.exportedAt) : '-'}</dd></div>
                <div><dt className="text-xs text-mute">Absensi</dt><dd className="text-ink">{sum.attendance} catatan</dd></div>
                <div><dt className="text-xs text-mute">Kegiatan</dt><dd className="text-ink">{sum.activities} catatan</dd></div>
                <div><dt className="text-xs text-mute">Rentang tanggal</dt><dd className="text-ink">{sum.from ? `${fmtDate(sum.from)} s.d. ${fmtDate(sum.to)}` : '-'}</dd></div>
                <div><dt className="text-xs text-mute">Versi struktur</dt><dd className="text-ink">v{sum.schemaVersion}</dd></div>
              </dl>
              <fieldset className="space-y-2">
                <legend className="mb-1 text-sm font-medium text-ink">Cara impor</legend>
                {[['merge', 'Gabungkan dengan data saat ini', 'Data yang sama tidak diduplikasi. Untuk tanggal absensi yang sama, catatan yang lebih baru dipakai.'],
                  ['replace', 'Ganti seluruh data lokal', `Data saat ini (${att.length} absensi, ${acts.length} kegiatan) dihapus dan diganti isi file.`]].map(([v, t, d]) => (
                  <label key={v} className={cx('flex cursor-pointer gap-3 rounded-md border p-3', mode === v ? 'border-wine-text bg-wine/15' : 'border-line')}>
                    <input type="radio" name="mode" checked={mode === v} onChange={() => setMode(v)} className="mt-1 accent-[#e0909f]" />
                    <span><span className="block text-sm text-ink">{t}</span><span className="block text-xs text-mute">{d}</span></span>
                  </label>
                ))}
              </fieldset>
            </div>
          )}
        </Modal>
      )}

      {confirmReplace && (
        <Confirm title="Ganti seluruh data lokal?" danger confirmLabel="Ya, ganti data" onCancel={() => setConfirmReplace(false)} onConfirm={doImport}>
          <p>Semua data di browser ini akan dihapus lalu diganti isi {pending?.name}. Tindakan ini tidak bisa dibatalkan.</p>
          <p>Jika data saat ini belum di-backup, batalkan dulu dan ekspor backup.</p>
        </Confirm>
      )}

      {wipe && (
        <Confirm title="Hapus semua data lokal?" danger confirmLabel="Hapus permanen" disabled={wipeText !== 'HAPUS'} onCancel={() => setWipe(false)}
          onConfirm={async () => { await guard(wipeAll, 'Semua data lokal dihapus.'); setWipe(false); }}>
          <p>Profil, absensi, kegiatan, dan pengaturan akan hilang permanen dari browser ini.</p>
          <Field label='Ketik HAPUS untuk melanjutkan'><input className={inputCls} value={wipeText} onChange={(e) => setWipeText(e.target.value)} autoComplete="off" /></Field>
        </Confirm>
      )}
    </div>
  );
}
