import { useEffect } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { LayoutDashboard, CalendarCheck, NotebookPen, FileText, UserRound, Settings } from 'lucide-react';
import { cx } from './ui';

const NAV = [
  { to: '/', label: 'Beranda', icon: LayoutDashboard, end: true },
  { to: '/absensi', label: 'Absensi', icon: CalendarCheck },
  { to: '/kegiatan', label: 'Kegiatan', icon: NotebookPen },
  { to: '/laporan', label: 'Laporan', icon: FileText },
  { to: '/profil', label: 'Profil', icon: UserRound },
  { to: '/pengaturan', label: 'Pengaturan', icon: Settings },
];

export default function Layout() {
  const { pathname } = useLocation();
  useEffect(() => window.scrollTo(0, 0), [pathname]);
  return (
    <div className="min-h-dvh">
      <aside className="no-print fixed inset-y-0 left-0 hidden w-60 flex-col border-r border-line bg-panel md:flex">
        <div className="px-6 pb-6 pt-8">
          <p className="font-serif text-2xl tracking-tight text-ink">Jurnal PKL</p>
          <p className="mt-1 text-xs leading-relaxed text-mute">Catatan praktik kerja lapangan, tersimpan di perangkat ini.</p>
        </div>
        <nav className="flex-1 space-y-0.5 px-3" aria-label="Menu utama">
          {NAV.map(({ to, label, icon: Icon, end }) => (
            <NavLink key={to} to={to} end={end}
              className={({ isActive }) => cx('flex items-center gap-3 border-l-2 px-3 py-2 text-sm transition-colors', isActive ? 'border-wine-text bg-raised text-ink' : 'border-transparent text-mute hover:bg-raised/60 hover:text-ink')}>
              <Icon size={17} aria-hidden="true" />{label}
            </NavLink>
          ))}
        </nav>
        <p className="border-t border-line px-6 py-4 text-xs leading-relaxed text-mute">Tanpa akun dan tanpa server. Buat backup secara berkala.</p>
      </aside>

      <header className="no-print flex items-center border-b border-line bg-panel px-4 py-3 md:hidden">
        <p className="font-serif text-xl text-ink">Jurnal PKL</p>
      </header>

      <main className="app-main pb-24 md:pb-0 md:pl-60">
        <div className="mx-auto max-w-5xl px-4 py-6 md:px-10 md:py-10"><Outlet /></div>
      </main>

      <nav className="no-print fixed inset-x-0 bottom-0 z-40 grid grid-cols-6 border-t border-line bg-panel md:hidden" aria-label="Menu utama">
        {NAV.map(({ to, label, icon: Icon, end }) => (
          <NavLink key={to} to={to} end={end}
            className={({ isActive }) => cx('flex flex-col items-center gap-1 py-2.5 text-[11px]', isActive ? 'text-wine-text' : 'text-mute')}>
            <Icon size={19} aria-hidden="true" />{label}
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
