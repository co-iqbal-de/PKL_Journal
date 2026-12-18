import { db, uid, STATUSES, PROFILE_FIELDS, SETTING_DEFAULTS, setSetting } from './store';
import { isDateStr, toDateStr } from './date';

export const APP_ID = 'pkl-journal';
export const SCHEMA_VERSION = 1;

export async function buildBackup() {
  const [profile, attendance, activities, settings] = await Promise.all([
    db.profile.toArray(), db.attendance.toArray(), db.activities.toArray(), db.settings.toArray(),
  ]);
  return {
    app: APP_ID,
    schemaVersion: SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    data: { profile, attendance, activities, settings: settings.filter((s) => s.key in SETTING_DEFAULTS) },
  };
}

export async function exportBackup() {
  const json = JSON.stringify(await buildBackup(), null, 2);
  const url = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = `jurnal-pkl-backup-${toDateStr()}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  await setSetting('lastBackupAt', new Date().toISOString());
}

const str = (v) => (typeof v === 'string' ? v : '');
const isoOrNull = (v) => {
  if (v == null || v === '') return null;
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? undefined : d.toISOString();
};

/** Validasi struktur file sebelum menyentuh database. Hanya field yang dikenal yang dibawa masuk. */
export function validateBackup(raw) {
  const errors = [];
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return { ok: false, errors: ['Isi file bukan backup Jurnal PKL.'] };
  if (raw.app !== APP_ID) errors.push('Penanda aplikasi tidak cocok. File ini bukan backup Jurnal PKL.');
  if (!Number.isInteger(raw.schemaVersion)) errors.push('Versi struktur data tidak ditemukan.');
  else if (raw.schemaVersion > SCHEMA_VERSION) errors.push(`File dibuat oleh versi aplikasi yang lebih baru (struktur v${raw.schemaVersion}). Perbarui aplikasi lebih dulu.`);
  const d = raw.data;
  if (!d || typeof d !== 'object') errors.push('Bagian data tidak ditemukan.');
  else ['profile', 'attendance', 'activities', 'settings'].forEach((k) => { if (!Array.isArray(d[k])) errors.push(`Bagian "${k}" harus berupa daftar.`); });
  if (errors.length) return { ok: false, errors };

  const nowIso = new Date().toISOString();
  const byDate = new Map();
  d.attendance.forEach((r, i) => {
    if (!r || typeof r !== 'object') return errors.push(`Absensi #${i + 1}: format tidak valid.`);
    if (!isDateStr(r.date)) return errors.push(`Absensi #${i + 1}: tanggal tidak valid.`);
    if (!STATUSES.includes(r.status)) return errors.push(`Absensi #${i + 1}: status tidak valid.`);
    const checkIn = isoOrNull(r.checkIn);
    const checkOut = isoOrNull(r.checkOut);
    if (checkIn === undefined || checkOut === undefined) return errors.push(`Absensi #${i + 1}: jam tidak valid.`);
    if (checkOut && !checkIn) return errors.push(`Absensi #${i + 1}: check out tanpa check in.`);
    const createdAt = isoOrNull(r.createdAt) || nowIso;
    const rec = { id: str(r.id) || uid(), date: r.date, status: r.status, checkIn, checkOut, note: str(r.note), createdAt, updatedAt: isoOrNull(r.updatedAt) || createdAt };
    const prev = byDate.get(rec.date);
    if (!prev || rec.updatedAt > prev.updatedAt) byDate.set(rec.date, rec);
  });
  const attendance = [...byDate.values()];

  const activities = [];
  d.activities.forEach((r, i) => {
    if (!r || typeof r !== 'object') return errors.push(`Kegiatan #${i + 1}: format tidak valid.`);
    if (!isDateStr(r.date)) return errors.push(`Kegiatan #${i + 1}: tanggal tidak valid.`);
    if (!str(r.title).trim()) return errors.push(`Kegiatan #${i + 1}: judul kosong.`);
    const createdAt = isoOrNull(r.createdAt) || nowIso;
    activities.push({
      id: str(r.id) || uid(), date: r.date, title: str(r.title), category: str(r.category), description: str(r.description),
      result: str(r.result), obstacle: str(r.obstacle), solution: str(r.solution), createdAt, updatedAt: isoOrNull(r.updatedAt) || createdAt,
    });
  });

  let profile = null;
  const p = d.profile[0];
  if (p && typeof p === 'object') {
    profile = { id: 'me', updatedAt: isoOrNull(p.updatedAt) || nowIso };
    PROFILE_FIELDS.forEach((k) => (profile[k] = str(p[k])));
  }

  const settings = [];
  d.settings.forEach((s) => {
    if (!s || !(s.key in SETTING_DEFAULTS)) return;
    if (typeof s.value === typeof SETTING_DEFAULTS[s.key]) settings.push({ key: s.key, value: s.value });
  });

  if (errors.length) return { ok: false, errors: errors.slice(0, 6).concat(errors.length > 6 ? [`Dan ${errors.length - 6} masalah lain.`] : []) };

  const dates = [...attendance, ...activities].map((r) => r.date).sort();
  return {
    ok: true,
    clean: { profile, attendance, activities, settings },
    summary: {
      exportedAt: isoOrNull(raw.exportedAt) || null,
      schemaVersion: raw.schemaVersion,
      name: profile?.fullName || '',
      attendance: attendance.length,
      activities: activities.length,
      from: dates[0] || null,
      to: dates[dates.length - 1] || null,
    },
  };
}

const sig = (a) => `${a.date}|${a.title.trim().toLowerCase()}|${a.description.trim().toLowerCase()}`;

/** mode: 'merge' | 'replace'. Berjalan dalam satu transaksi: gagal berarti tidak ada yang berubah. */
export async function applyImport(clean, mode) {
  const stats = { added: 0, updated: 0, skipped: 0 };
  await db.transaction('rw', db.profile, db.attendance, db.activities, db.settings, async () => {
    if (mode === 'replace') {
      await Promise.all([db.profile.clear(), db.attendance.clear(), db.activities.clear()]);
      await db.settings.where('key').anyOf(Object.keys(SETTING_DEFAULTS)).delete();
      if (clean.profile) await db.profile.put(clean.profile);
      await db.attendance.bulkAdd(clean.attendance);
      await db.activities.bulkAdd(clean.activities);
      await db.settings.bulkPut(clean.settings);
      stats.added = clean.attendance.length + clean.activities.length;
      return;
    }
    // Gabungkan
    if (clean.profile) {
      const cur = await db.profile.get('me');
      if (!cur) await db.profile.put(clean.profile);
      else {
        const filled = { ...cur };
        PROFILE_FIELDS.forEach((k) => { if (!cur[k] && clean.profile[k]) filled[k] = clean.profile[k]; });
        await db.profile.put(filled);
      }
    }
    const curAtt = await db.attendance.toArray();
    const attByDate = new Map(curAtt.map((r) => [r.date, r]));
    const attIds = new Set(curAtt.map((r) => r.id));
    for (const r of clean.attendance) {
      const ex = attByDate.get(r.date);
      if (!ex) {
        await db.attendance.add(attIds.has(r.id) ? { ...r, id: uid() } : r);
        stats.added++;
      } else if (r.updatedAt > ex.updatedAt) {
        await db.attendance.put({ ...r, id: ex.id });
        stats.updated++;
      } else stats.skipped++;
    }
    const curAct = await db.activities.toArray();
    const actById = new Map(curAct.map((a) => [a.id, a]));
    const actSigs = new Set(curAct.map(sig));
    for (const r of clean.activities) {
      const ex = actById.get(r.id);
      if (ex) {
        if (r.updatedAt > ex.updatedAt) { await db.activities.put(r); stats.updated++; } else stats.skipped++;
      } else if (actSigs.has(sig(r))) stats.skipped++;
      else { await db.activities.add(r); actSigs.add(sig(r)); stats.added++; }
    }
    for (const s of clean.settings) if (!(await db.settings.get(s.key))) await db.settings.put(s);
  });
  return stats;
}
