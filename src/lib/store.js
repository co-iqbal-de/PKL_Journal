import Dexie from 'dexie';
import { toDateStr, isDateStr, atTime, fmtTime } from './date';

export const STATUSES = ['Hadir', 'Izin', 'Sakit', 'Libur'];
export const DEFAULT_CATEGORIES = ['Pekerjaan teknis', 'Pemecahan masalah', 'Administrasi', 'Pembelajaran', 'Dokumentasi', 'Rapat dan koordinasi'];
export const PROFILE_FIELDS = [
  'fullName', 'nis', 'school', 'major', 'grade', 'workplace', 'workplaceAddress',
  'schoolSupervisor', 'industrySupervisor', 'startDate', 'endDate',
];
export const SETTING_DEFAULTS = { city: '', reminderDays: 7 };

export class AppError extends Error {}

export const db = new Dexie('pkl-journal');
db.version(1).stores({
  profile: 'id',
  attendance: 'id, &date, status',
  activities: 'id, date, category',
  settings: 'key',
});

export const uid = () =>
  globalThis.crypto?.randomUUID ? globalThis.crypto.randomUUID() : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
const stamp = () => new Date().toISOString();

/* ---------- Profil & pengaturan ---------- */
export async function saveProfile(p) {
  if (!p.fullName?.trim()) throw new AppError('Nama lengkap wajib diisi.');
  if (p.startDate && p.endDate && p.endDate < p.startDate) throw new AppError('Tanggal selesai tidak boleh sebelum tanggal mulai.');
  const clean = {};
  PROFILE_FIELDS.forEach((k) => (clean[k] = (p[k] || '').trim()));
  await db.profile.put({ ...clean, id: 'me', updatedAt: stamp() });
}
export const setSetting = (key, value) => db.settings.put({ key, value });

/* ---------- Absensi ---------- */
export async function checkIn(note = '') {
  const now = new Date();
  const date = toDateStr(now);
  return db.transaction('rw', db.attendance, async () => {
    const ex = await db.attendance.where('date').equals(date).first();
    if (ex) {
      throw new AppError(
        ex.checkIn
          ? `Anda sudah check in hari ini pukul ${fmtTime(ex.checkIn)}.`
          : `Hari ini sudah tercatat sebagai ${ex.status}. Ubah catatannya lewat riwayat absensi.`,
      );
    }
    const t = stamp();
    await db.attendance.add({ id: uid(), date, status: 'Hadir', checkIn: now.toISOString(), checkOut: null, note: note.trim(), createdAt: t, updatedAt: t });
  });
}

export async function checkOut() {
  const now = new Date();
  const date = toDateStr(now);
  return db.transaction('rw', db.attendance, async () => {
    const ex = await db.attendance.where('date').equals(date).first();
    if (!ex || ex.status !== 'Hadir' || !ex.checkIn) throw new AppError('Check out tidak bisa dilakukan sebelum check in hari ini.');
    if (ex.checkOut) throw new AppError(`Anda sudah check out hari ini pukul ${fmtTime(ex.checkOut)}.`);
    if (now <= new Date(ex.checkIn)) throw new AppError('Jam perangkat saat ini tidak berada setelah jam check in. Periksa pengaturan jam perangkat.');
    await db.attendance.update(ex.id, { checkOut: now.toISOString(), updatedAt: stamp() });
  });
}

export async function saveAttendance(f, id) {
  if (!isDateStr(f.date)) throw new AppError('Tanggal tidak valid.');
  if (!STATUSES.includes(f.status)) throw new AppError('Status tidak valid.');
  let inIso = null;
  let outIso = null;
  if (f.status === 'Hadir') {
    if (f.date > toDateStr()) throw new AppError('Status Hadir tidak dapat dicatat untuk tanggal yang belum tiba.');
    if (f.checkOut && !f.checkIn) throw new AppError('Check out tidak bisa diisi tanpa check in.');
    if (f.checkIn) inIso = atTime(f.date, f.checkIn);
    if (f.checkOut) {
      outIso = atTime(f.date, f.checkOut);
      if (outIso <= inIso) throw new AppError('Jam check out harus setelah jam check in.');
    }
  }
  return db.transaction('rw', db.attendance, async () => {
    const dup = await db.attendance.where('date').equals(f.date).first();
    if (dup && dup.id !== id) throw new AppError('Tanggal itu sudah punya catatan absensi. Ubah catatan yang sudah ada.');
    const body = { date: f.date, status: f.status, checkIn: inIso, checkOut: outIso, note: (f.note || '').trim(), updatedAt: stamp() };
    if (id) await db.attendance.update(id, body);
    else await db.attendance.add({ ...body, id: uid(), createdAt: stamp() });
  });
}
export const deleteAttendance = (id) => db.attendance.delete(id);

/* ---------- Kegiatan ---------- */
export async function saveActivity(f, id) {
  const rec = {
    date: f.date,
    title: (f.title || '').trim(),
    category: (f.category || '').trim(),
    description: (f.description || '').trim(),
    result: (f.result || '').trim(),
    obstacle: (f.obstacle || '').trim(),
    solution: (f.solution || '').trim(),
  };
  if (!isDateStr(rec.date)) throw new AppError('Tanggal tidak valid.');
  if (!rec.title) throw new AppError('Judul kegiatan wajib diisi.');
  if (!rec.category) throw new AppError('Kategori wajib diisi.');
  if (!rec.description) throw new AppError('Deskripsi kegiatan wajib diisi.');
  if (id) await db.activities.update(id, { ...rec, updatedAt: stamp() });
  else await db.activities.add({ ...rec, id: uid(), createdAt: stamp(), updatedAt: stamp() });
}
export const deleteActivity = (id) => db.activities.delete(id);

export const wipeAll = () =>
  db.transaction('rw', db.profile, db.attendance, db.activities, db.settings, async () => {
    await Promise.all([db.profile.clear(), db.attendance.clear(), db.activities.clear(), db.settings.clear()]);
  });
