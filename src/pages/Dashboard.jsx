import { Link } from 'react-router-dom';
import { HardDriveDownload, ChevronRight } from 'lucide-react';
import { useActivities, useAttendance, useNow, useProfile, useSettings } from '../hooks';
import { STATUSES } from '../lib/store';
import { toDateStr, parseDate, daysBetween, fmtMonth, fmtShort } from '../lib/date';
import TodayCard from '../components/TodayCard';
import { Loading, Notice, Empty } from '../components/ui';

export default function Dashboard() {
  const profile = useProfile(), att = useAttendance(), acts = useActivities(), settings = useSettings();
  const now = useNow();
  if (profile === undefined || !att || !acts || !settings) return <Loading />;

  const today = toDateStr(now), ym = today.slice(0, 7), d = parseDate(today);
  const h = now.getHours();
  const greet = h < 11 ? 'pagi' : h < 15 ? 'siang' : h < 18 ? 'sore' : 'malam';
  const first = profile?.fullName?.trim().split(/\s+/)[0];
  const month = att.filter((r) => r.date.startsWith(ym));

  let prog = null;
  if (profile?.startDate && profile?.endDate) {
    const total = daysBetween(profile.startDate, profile.endDate) + 1;
    const elapsed = Math.min(Math.max(daysBetween(profile.startDate, today) + 1, 0), total);
    prog = { total, elapsed, pct: Math.round((elapsed / total) * 100), left: Math.max(total - elapsed, 0), state: today < profile.startDate ? 'before' : today > profile.endDate ? 'done' : 'on' };
  }

  const last = settings.lastBackupAt;
  const stale = settings.reminderDays > 0 && (!last || daysBetween(toDateStr(new Date(last)), today) >= settings.reminderDays);
  const hasData = att.length + acts.length > 0;
  const recent = [...acts].sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt)).slice(0, 5);

  return (
    <div>
      <header className="border-b border-line pb-8">
        <p className="text-sm text-mute">{d.toLocaleDateString('id-ID', { weekday: 'long' })}</p>
        <h1 className="font-serif text-6xl leading-none tracking-tight text-ink md:text-7xl">
          {d.toLocaleDateString('id-ID', { day: 'numeric', month: 'long' })}
        </h1>
        <p className="mt-4 text-base text-mute">
          {first ? `Selamat ${greet}, ${first}.` : `Selamat ${greet}.`}{' '}
          {!profile && <Link to="/profil" className="text-wine-text underline underline-offset-2">Lengkapi profil PKL</Link>}
        </p>
      </header>

      {hasData && stale && (
        <div className="mt-6">
          <Notice icon={HardDriveDownload} tone="warn">
            {last ? 'Backup terakhir sudah lebih dari seminggu.' : 'Data Anda belum pernah di-backup.'} Data hanya ada di browser ini dan bisa hilang jika data browser dihapus.{' '}
            <Link to="/pengaturan" className="underline underline-offset-2">Buat backup sekarang</Link>.
          </Notice>
        </div>
      )}

      <div className="mt-8 grid gap-6 md:grid-cols-2">
        <TodayCard />
        <section className="rounded-lg border border-line bg-panel p-5" aria-labelledby="prog-h">
          <h2 id="prog-h" className="font-serif text-xl text-ink">Perjalanan PKL</h2>
          {!prog ? (
            <p className="mt-4 text-sm leading-relaxed text-mute">Tanggal mulai dan selesai PKL belum diisi. <Link to="/profil" className="text-wine-text underline underline-offset-2">Atur di Profil</Link> untuk melihat kemajuan.</p>
          ) : (
            <div className="mt-4">
              <p className="font-serif text-4xl text-ink">
                {prog.state === 'before' ? 'Belum dimulai' : prog.state === 'done' ? 'Selesai' : `Hari ke-${prog.elapsed}`}
                {prog.state === 'on' && <span className="text-xl text-mute"> dari {prog.total}</span>}
              </p>
              <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-raised" role="progressbar" aria-valuenow={prog.pct} aria-valuemin={0} aria-valuemax={100} aria-label="Kemajuan PKL">
                <div className="h-full bg-wine-text" style={{ width: `${prog.pct}%` }} />
              </div>
              <p className="mt-3 text-sm text-mute">
                {prog.state === 'on' ? `${prog.pct}% berjalan, sisa ${prog.left} hari kalender.` : prog.state === 'before' ? `Mulai ${fmtShort(profile.startDate)}.` : `Berakhir ${fmtShort(profile.endDate)}.`}
              </p>
            </div>
          )}
        </section>
      </div>

      <section className="mt-10" aria-labelledby="rekap-h">
        <h2 id="rekap-h" className="font-serif text-xl text-ink">Rekap {fmtMonth(ym)}</h2>
        <dl className="mt-4 grid grid-cols-2 divide-line border-y border-line sm:grid-cols-5 sm:divide-x">
          {[...STATUSES.map((s) => [s, month.filter((r) => r.status === s).length]), ['Kegiatan', acts.filter((a) => a.date.startsWith(ym)).length]].map(([k, n]) => (
            <div key={k} className="px-4 py-4 first:pl-0">
              <dt className="text-xs text-mute">{k}</dt>
              <dd className="font-serif text-4xl text-ink">{n}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="mt-10" aria-labelledby="recent-h">
        <div className="flex items-baseline justify-between">
          <h2 id="recent-h" className="font-serif text-xl text-ink">Kegiatan terbaru</h2>
          <Link to="/kegiatan" className="flex items-center gap-1 text-sm text-wine-text hover:text-ink">Semua kegiatan <ChevronRight size={15} aria-hidden="true" /></Link>
        </div>
        {recent.length === 0 ? (
          <div className="mt-4"><Empty title="Belum ada kegiatan">Catat apa yang Anda kerjakan hari ini agar laporan PKL terisi sendiri.</Empty></div>
        ) : (
          <ul className="mt-3 divide-y divide-line border-y border-line">
            {recent.map((a) => (
              <li key={a.id} className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 py-3">
                <span className="text-sm font-medium text-ink">{a.title}</span>
                <span className="text-xs text-mute">{a.category}, {fmtShort(a.date)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
