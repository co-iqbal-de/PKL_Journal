import { STATUSES } from './store';
import { toDateStr, fmtDate, fmtShort, fmtTime, weekRange, monthStart, monthEnd, fmtMonth } from './date';

export const REPORT_TYPES = [
  { id: 'attendance', label: 'Absensi' },
  { id: 'daily', label: 'Harian' },
  { id: 'weekly', label: 'Mingguan' },
  { id: 'monthly', label: 'Bulanan' },
  { id: 'full', label: 'Keseluruhan PKL' },
];
const TITLES = {
  attendance: 'Laporan Absensi PKL',
  daily: 'Laporan Kegiatan Harian PKL',
  weekly: 'Laporan Mingguan PKL',
  monthly: 'Laporan Bulanan PKL',
  full: 'Laporan Keseluruhan PKL',
};

export function dataRange(profile, attendance, activities) {
  if (profile?.startDate && profile?.endDate) return [profile.startDate, profile.endDate];
  const all = [...attendance, ...activities].map((r) => r.date).sort();
  const today = toDateStr();
  return [all[0] || today, all[all.length - 1] || today];
}

export function resolveRange(type, o, profile, attendance, activities) {
  const def = dataRange(profile, attendance, activities);
  if (type === 'daily') return [o.date, o.date];
  if (type === 'weekly') return weekRange(o.date);
  if (type === 'monthly') return [monthStart(o.month), monthEnd(o.month)];
  if (type === 'attendance') return [o.from || def[0], o.to || def[1]];
  return def;
}

const rangeLabel = (a, b) => (a === b ? fmtDate(a) : `${fmtDate(a)} s.d. ${fmtDate(b)}`);

export function buildReport({ type, range, profile, attendance, activities, city, monthLabel }) {
  const [from, to] = range;
  const p = profile || {};
  const v = (x) => x || '-';
  const inRange = (r) => r.date >= from && r.date <= to;
  const att = attendance.filter(inRange).sort((a, b) => a.date.localeCompare(b.date));
  const act = activities.filter(inRange).sort((a, b) => a.date.localeCompare(b.date) || a.createdAt.localeCompare(b.createdAt));

  const identity = [
    ['Nama', v(p.fullName)], ['NIS/NISN', v(p.nis)], ['Sekolah', v(p.school)], ['Jurusan', v(p.major)], ['Kelas', v(p.grade)],
    ['Tempat PKL', v(p.workplace)],
    ...(p.workplaceAddress ? [['Alamat PKL', p.workplaceAddress]] : []),
    ['Pembimbing Sekolah', v(p.schoolSupervisor)], ['Pembimbing Industri', v(p.industrySupervisor)],
    ['Periode PKL', p.startDate && p.endDate ? rangeLabel(p.startDate, p.endDate) : '-'],
    ['Periode Laporan', type === 'monthly' && monthLabel ? `${fmtMonth(monthLabel)} (${rangeLabel(from, to)})` : rangeLabel(from, to)],
  ];

  const attendanceTable = {
    head: ['No', 'Tanggal', 'Status', 'Masuk', 'Pulang', 'Keterangan'],
    widths: [10, 36, 20, 16, 16, null],
    rows: att.map((r, i) => [String(i + 1), fmtShort(r.date), r.status, fmtTime(r.checkIn), fmtTime(r.checkOut), r.note || '-']),
  };
  const activityTable = {
    head: ['No', 'Tanggal', 'Kegiatan', 'Uraian', 'Hasil', 'Kendala dan solusi'],
    widths: [9, 22, 30, 36, 30, null],
    rows: act.map((r, i) => [
      String(i + 1), fmtShort(r.date).replace(/^\S+\s/, ''), `${r.title}\n(${r.category || '-'})`, r.description, r.result || '-',
      r.obstacle || r.solution ? `Kendala: ${r.obstacle || '-'}\nSolusi: ${r.solution || '-'}` : '-',
    ]),
  };

  return {
    type,
    title: TITLES[type],
    school: p.school || '',
    identity,
    summary: STATUSES.map((s) => [s, att.filter((r) => r.status === s).length]),
    attendance: attendanceTable,
    activities: type === 'attendance' ? null : activityTable,
    signers: [
      { role: 'Siswa PKL', name: p.fullName || '' },
      { role: 'Pembimbing Industri', name: p.industrySupervisor || '' },
      { role: 'Pembimbing Sekolah', name: p.schoolSupervisor || '' },
    ],
    dateLine: `${city ? `${city}, ` : ''}${fmtDate(toDateStr())}`,
    note: 'Waktu check in dan check out dicatat dari jam perangkat pengguna dan tidak diverifikasi oleh server.',
    filename: `laporan-pkl-${type}-${from}${from === to ? '' : `_${to}`}.pdf`,
  };
}
