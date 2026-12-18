const pad = (n) => String(n).padStart(2, '0');

export const toDateStr = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const parseDate = (s) => {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
};
export const isDateStr = (s) => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && toDateStr(parseDate(s)) === s;
export const addDays = (s, n) => {
  const d = parseDate(s);
  d.setDate(d.getDate() + n);
  return toDateStr(d);
};
export const daysBetween = (a, b) => Math.round((parseDate(b) - parseDate(a)) / 86400000);

export const fmtDate = (s) => parseDate(s).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
export const fmtLong = (s) => parseDate(s).toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
export const fmtShort = (s) => parseDate(s).toLocaleDateString('id-ID', { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' });
export const fmtMonth = (ym) => parseDate(`${ym}-01`).toLocaleDateString('id-ID', { month: 'long', year: 'numeric' });
export const fmtStamp = (iso) =>
  new Date(iso).toLocaleString('id-ID', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' }).replace('.', ':');

export const timeStr = (iso) => {
  const d = new Date(iso);
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
};
export const fmtTime = (iso) => (iso ? timeStr(iso) : '-');
export const atTime = (date, hhmm) => new Date(`${date}T${hhmm}:00`).toISOString();

export const monthStart = (ym) => `${ym}-01`;
export const monthEnd = (ym) => {
  const [y, m] = ym.split('-').map(Number);
  return toDateStr(new Date(y, m, 0));
};
export const shiftMonth = (ym, n) => {
  const [y, m] = ym.split('-').map(Number);
  const d = new Date(y, m - 1 + n, 1);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
};
export const weekRange = (s) => {
  const dow = (parseDate(s).getDay() + 6) % 7; // Senin = 0
  const start = addDays(s, -dow);
  return [start, addDays(start, 6)];
};
export const fmtDuration = (fromIso, toIso) => {
  const mins = Math.max(0, Math.round((new Date(toIso) - new Date(fromIso)) / 60000));
  return `${Math.floor(mins / 60)} j ${mins % 60} m`;
};
