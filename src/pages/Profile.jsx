import { useState } from 'react';
import { useProfile } from '../hooks';
import { saveProfile } from '../lib/store';
import { fmtStamp } from '../lib/date';
import { Button, Field, Loading, PageHeader, inputCls, useToast } from '../components/ui';

const FIELDS = [
  ['fullName', 'Nama lengkap', 'text', true], ['nis', 'NIS/NISN', 'text'],
  ['school', 'Asal sekolah', 'text'], ['major', 'Jurusan', 'text'], ['grade', 'Kelas', 'text'],
  ['workplace', 'Tempat PKL', 'text'], ['workplaceAddress', 'Alamat tempat PKL (opsional)', 'text', false, true],
  ['schoolSupervisor', 'Nama pembimbing sekolah', 'text'], ['industrySupervisor', 'Nama pembimbing industri', 'text'],
  ['startDate', 'Tanggal mulai PKL', 'date'], ['endDate', 'Tanggal selesai PKL', 'date'],
];

function ProfileForm({ initial }) {
  const { guard } = useToast();
  const [f, setF] = useState(initial);
  return (
    <form className="grid gap-5 sm:grid-cols-2" onSubmit={(e) => { e.preventDefault(); guard(() => saveProfile(f), 'Profil disimpan.'); }}>
      {FIELDS.map(([k, label, type, req, wide]) => (
        <Field key={k} label={req ? `${label} (wajib)` : label} className={wide ? 'sm:col-span-2' : ''}>
          <input type={type} className={inputCls} value={f[k] || ''} onChange={(e) => setF({ ...f, [k]: e.target.value })} autoComplete="off" />
        </Field>
      ))}
      <div className="flex items-center gap-4 sm:col-span-2">
        <Button type="submit">Simpan profil</Button>
        {initial.updatedAt && <p className="text-xs text-mute">Terakhir disimpan {fmtStamp(initial.updatedAt)}</p>}
      </div>
    </form>
  );
}

export default function Profile() {
  const profile = useProfile();
  if (profile === undefined) return <Loading />;
  return (
    <div>
      <PageHeader title="Profil" lead="Identitas ini tersimpan hanya di perangkat Anda dan dipakai otomatis pada setiap laporan. Tidak dikirim ke mana pun." />
      <div className="max-w-3xl"><ProfileForm key={profile?.updatedAt || 'new'} initial={profile || {}} /></div>
    </div>
  );
}
