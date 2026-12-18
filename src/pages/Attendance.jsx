import { useState } from 'react';
import { ChevronLeft, ChevronRight, Pencil, Plus, Trash2 } from 'lucide-react';
import { useAttendance, useNow } from '../hooks';
import { STATUSES, saveAttendance, deleteAttendance } from '../lib/store';
import { toDateStr, parseDate, monthEnd, shiftMonth, fmtMonth, fmtLong, fmtShort, fmtTime, timeStr } from '../lib/date';
import TodayCard from '../components/TodayCard';
import { Button, Confirm, Empty, Field, Loading, Modal, PageHeader, StatusBadge, cx, inputCls, statusFill, useToast } from '../components/ui';

function AttendanceForm({ initial, onClose }) {
  const { guard } = useToast();
  const [f, setF] = useState({
    date: initial.date, status: initial.status || 'Hadir', note: initial.note || '',
    checkIn: initial.checkIn ? timeStr(initial.checkIn) : '', checkOut: initial.checkOut ? timeStr(initial.checkOut) : '',
  });
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const save = async () => { const r = await guard(() => saveAttendance(f, initial.id), 'Absensi disimpan.'); if (r.ok) onClose(); };
  return (
    <Modal title={initial.id ? 'Ubah absensi' : 'Catat absensi'} onClose={onClose}
      footer={<><Button variant="outline" onClick={onClose}>Batal</Button><Button onClick={save}>Simpan</Button></>}>
      <div className="space-y-4">
        <Field label="Tanggal"><input type="date" className={inputCls} value={f.date} onChange={set('date')} /></Field>
        <fieldset>
          <legend className="mb-1.5 text-sm font-medium text-ink">Status</legend>
          <div className="grid grid-cols-4 gap-2">
            {STATUSES.map((s) => (
              <button key={s} type="button" aria-pressed={f.status === s} onClick={() => setF({ ...f, status: s })}
                className={cx('rounded-md border px-2 py-2 text-sm', f.status === s ? 'border-wine-text bg-wine/25 text-ink' : 'border-line text-mute hover:bg-raised')}>{s}</button>
            ))}
          </div>
        </fieldset>
        {f.status === 'Hadir' && (
          <div className="grid grid-cols-2 gap-3">
            <Field label="Jam masuk"><input type="time" className={inputCls} value={f.checkIn} onChange={set('checkIn')} /></Field>
            <Field label="Jam pulang" hint="Isi hanya jika jam masuk sudah ada."><input type="time" className={inputCls} value={f.checkOut} onChange={set('checkOut')} /></Field>
          </div>
        )}
        <Field label="Keterangan"><textarea rows={3} className={inputCls} value={f.note} onChange={set('note')} placeholder="Opsional" /></Field>
      </div>
    </Modal>
  );
}

export default function Attendance() {
  const att = useAttendance();
  const now = useNow();
  const { guard } = useToast();
  const today = toDateStr(now);
  const [ym, setYm] = useState(toDateStr().slice(0, 7));
  const [form, setForm] = useState(null);
  const [del, setDel] = useState(null);
  if (!att) return <Loading />;

  const byDate = new Map(att.map((r) => [r.date, r]));
  const month = att.filter((r) => r.date.startsWith(ym));
  const lead = (parseDate(`${ym}-01`).getDay() + 6) % 7;
  const days = parseInt(monthEnd(ym).slice(8), 10);
  const cells = [...Array(lead).fill(null), ...Array.from({ length: days }, (_, i) => `${ym}-${String(i + 1).padStart(2, '0')}`)];

  return (
    <div>
      <PageHeader title="Absensi" lead="Check in dan check out memakai jam perangkat Anda. Hari yang terlewat bisa dicatat manual."
        actions={<Button icon={Plus} onClick={() => setForm({ date: today })}>Catat manual</Button>} />

      <div className="grid gap-8 lg:grid-cols-[22rem_1fr]">
        <TodayCard />
        <section aria-labelledby="cal-h">
          <div className="flex items-center justify-between">
            <h2 id="cal-h" className="font-serif text-xl text-ink">{fmtMonth(ym)}</h2>
            <div className="flex gap-1">
              <Button variant="ghost" aria-label="Bulan sebelumnya" onClick={() => setYm(shiftMonth(ym, -1))} className="!px-2"><ChevronLeft size={18} /></Button>
              <Button variant="ghost" aria-label="Bulan berikutnya" onClick={() => setYm(shiftMonth(ym, 1))} className="!px-2"><ChevronRight size={18} /></Button>
            </div>
          </div>
          <p className="mt-1 text-sm text-mute">
            {STATUSES.map((s) => `${s} ${month.filter((r) => r.status === s).length}`).join(', ')}
          </p>
          <div className="mt-4 grid grid-cols-7 gap-1 text-center">
            {['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'].map((d) => <div key={d} className="pb-1 text-xs text-mute">{d}</div>)}
            {cells.map((d, i) => {
              if (!d) return <div key={`b${i}`} />;
              const r = byDate.get(d);
              return (
                <button key={d} type="button" onClick={() => setForm(r || { date: d })}
                  aria-label={`${fmtLong(d)}: ${r ? r.status : 'belum ada catatan'}`}
                  className={cx('flex aspect-square flex-col items-center justify-center rounded-md text-sm', r ? statusFill[r.status] : 'bg-panel text-mute hover:bg-raised', d === today && 'ring-1 ring-wine-text')}>
                  <span>{Number(d.slice(8))}</span>
                  <span className="text-[10px] leading-none">{r ? r.status[0] : ''}</span>
                </button>
              );
            })}
          </div>
          <p className="mt-2 text-xs text-mute">H hadir, I izin, S sakit, L libur. Ketuk tanggal untuk mencatat atau mengubah.</p>
        </section>
      </div>

      <section className="mt-10" aria-labelledby="hist-h">
        <h2 id="hist-h" className="font-serif text-xl text-ink">Riwayat {fmtMonth(ym)}</h2>
        {month.length === 0 ? (
          <div className="mt-4"><Empty title="Belum ada catatan bulan ini">Check in dari panel hari ini, atau ketuk tanggal pada kalender untuk mencatat manual.</Empty></div>
        ) : (
          <ul className="mt-3 divide-y divide-line border-y border-line">
            {[...month].reverse().map((r) => (
              <li key={r.id} className="grid grid-cols-[1fr_auto] items-center gap-3 py-3">
                <div>
                  <p className="text-sm font-medium text-ink">{fmtShort(r.date)}</p>
                  <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-mute">
                    <StatusBadge status={r.status} />
                    {r.status === 'Hadir' && <span>{fmtTime(r.checkIn)} sampai {fmtTime(r.checkOut)}</span>}
                    {r.note && <span className="text-mute">{r.note}</span>}
                  </div>
                </div>
                <div className="flex gap-1">
                  <Button variant="ghost" aria-label={`Ubah absensi ${r.date}`} onClick={() => setForm(r)} className="!px-2"><Pencil size={16} /></Button>
                  <Button variant="ghost" aria-label={`Hapus absensi ${r.date}`} onClick={() => setDel(r)} className="!px-2"><Trash2 size={16} /></Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      {form && <AttendanceForm key={form.id || form.date} initial={form} onClose={() => setForm(null)} />}
      {del && (
        <Confirm title="Hapus catatan absensi?" danger confirmLabel="Hapus" onCancel={() => setDel(null)}
          onConfirm={async () => { await guard(() => deleteAttendance(del.id), 'Absensi dihapus.'); setDel(null); }}>
          <p>Catatan {fmtLong(del.date)} ({del.status}) akan dihapus dari perangkat ini.</p>
        </Confirm>
      )}
    </div>
  );
}
