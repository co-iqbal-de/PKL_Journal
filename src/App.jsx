import { useEffect, useState } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { db } from './lib/store';
import { ToastProvider } from './components/ui';
import Layout from './components/Layout';
import Dashboard from './pages/Dashboard';
import Attendance from './pages/Attendance';
import Activities from './pages/Activities';
import Reports from './pages/Reports';
import Profile from './pages/Profile';
import SettingsPage from './pages/Settings';

function DbError({ error }) {
  return (
    <main className="mx-auto max-w-lg px-6 py-20">
      <h1 className="font-serif text-3xl text-ink">Penyimpanan lokal tidak tersedia</h1>
      <p className="mt-3 text-sm leading-relaxed text-mute">
        Jurnal PKL menyimpan data di IndexedDB milik browser, dan browser ini menolak aksesnya. Penyebab yang umum: mode privat/penyamaran,
        penyimpanan situs diblokir, atau ruang penyimpanan penuh. Buka aplikasi di jendela biasa, izinkan penyimpanan situs, lalu muat ulang.
      </p>
      <p className="mt-3 text-xs text-mute">Detail: {String(error?.message || error)}</p>
    </main>
  );
}

export default function App() {
  const [dbError, setDbError] = useState(null);
  useEffect(() => { db.open().catch(setDbError); }, []);
  if (dbError) return <DbError error={dbError} />;
  return (
    <ToastProvider>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<Dashboard />} />
          <Route path="absensi" element={<Attendance />} />
          <Route path="kegiatan" element={<Activities />} />
          <Route path="laporan" element={<Reports />} />
          <Route path="profil" element={<Profile />} />
          <Route path="pengaturan" element={<SettingsPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </ToastProvider>
  );
}
