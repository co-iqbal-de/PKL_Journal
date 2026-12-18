import { useEffect, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, SETTING_DEFAULTS } from './lib/store';

// undefined = masih memuat
export const useProfile = () => useLiveQuery(async () => (await db.profile.get('me')) ?? null, []);
export const useAttendance = () => useLiveQuery(() => db.attendance.orderBy('date').toArray(), []);
export const useActivities = () => useLiveQuery(() => db.activities.orderBy('date').toArray(), []);
export const useSettings = () =>
  useLiveQuery(async () => {
    const rows = await db.settings.toArray();
    return { ...SETTING_DEFAULTS, ...Object.fromEntries(rows.map((r) => [r.key, r.value])) };
  }, []);

export function useNow(ms = 30000) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), ms);
    return () => clearInterval(t);
  }, [ms]);
  return now;
}
