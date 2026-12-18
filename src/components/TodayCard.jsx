import { useState } from 'react';
import { LogIn, LogOut, Info } from 'lucide-react';
import { useAttendance, useNow } from '../hooks';
import { checkIn, checkOut, saveAttendance } from '../lib/store';
import { toDateStr, fmtTime, timeStr, fmtDuration } from '../lib/date';
import { Button, StatusBadge, inputCls, useToast } from './ui';

export default function TodayCard() {
  const att = useAttendance();
  const now = useNow(15000);
  const { guard } = useToast();
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  if (!att) return null;
  const today = toDateStr(now);
  const rec = att.find((r) => r.date === today);

  const run = async (fn, msg) => {
    setBusy(true);
    const res = await guard(fn, msg);
    setBusy(false);
    if (res.ok) setNote('');
  };

  return (
    <section className="rounded-lg border border-line bg-panel p-5" aria-labelledby="today-h">
      <div className="flex items-baseline justify-between gap-3">
        <h2 id="today-h" className="font-serif text-xl text-ink">Absensi hari ini</h2>
        <p className="text-xs text-mute">Jam perangkat {timeStr(now.toISOString())}</p>
      </div>

      {!rec && (
        <div className="mt-4 space-y-3">
          <input className={inputCls} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Keterangan (opsional)" aria-label="Keterangan absensi" />
          <Button icon={LogIn} disabled={busy} onClick={() => run(() => checkIn(note), 'Check in tercatat.')} className="w-full">Check in</Button>
          <p className="text-xs text-mute">
            Tidak masuk hari ini?{' '}
            {['Izin', 'Sakit', 'Libur'].map((s, i) => (
              <span key={s}>
                {i > 0 && ', '}
                <button type="button" disabled={busy} className="text-wine-text underline underline-offset-2 hover:text-ink"
                  onClick={() => run(() => saveAttendance({ date: today, status: s, note }), `Tercatat sebagai ${s}.`)}>{s}</button>
              </span>
            ))}
          </p>
        </div>
      )}

      {rec && (
        <div className="mt-4 space-y-4">
          <StatusBadge status={rec.status} />
          {rec.status === 'Hadir' ? (
            <dl className="grid grid-cols-3 gap-3 text-sm">
              <div><dt className="text-xs text-mute">Masuk</dt><dd className="font-serif text-2xl text-ink">{fmtTime(rec.checkIn)}</dd></div>
              <div><dt className="text-xs text-mute">Pulang</dt><dd className="font-serif text-2xl text-ink">{fmtTime(rec.checkOut)}</dd></div>
              <div><dt className="text-xs text-mute">Durasi</dt><dd className="font-serif text-2xl text-ink">{rec.checkIn && rec.checkOut ? fmtDuration(rec.checkIn, rec.checkOut) : '-'}</dd></div>
            </dl>
          ) : (
            <p className="text-sm text-mute">{rec.note || 'Tanpa keterangan.'}</p>
          )}
          {rec.status === 'Hadir' && rec.checkIn && !rec.checkOut && (
            <Button icon={LogOut} disabled={busy} onClick={() => run(() => checkOut(), 'Check out tercatat.')} className="w-full">Check out</Button>
          )}
          {rec.status === 'Hadir' && !rec.checkIn && <p className="text-xs text-mute">Hari ini dicatat manual tanpa jam. Lengkapi lewat riwayat absensi.</p>}
        </div>
      )}

      <p className="mt-4 flex gap-2 border-t border-line pt-3 text-xs leading-relaxed text-mute">
        <Info size={14} className="mt-0.5 shrink-0" aria-hidden="true" />
        Waktu mengikuti jam perangkat Anda, bukan waktu server yang terverifikasi.
      </p>
    </section>
  );
}
