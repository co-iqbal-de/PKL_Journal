import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Download, Printer, TriangleAlert } from 'lucide-react';
import { useActivities, useAttendance, useProfile, useSettings } from '../hooks';
import { REPORT_TYPES, buildReport, dataRange, resolveRange } from '../lib/report';
import { savePdf } from '../lib/pdf';
import { toDateStr } from '../lib/date';
import { Button, Field, Loading, Notice, PageHeader, cx, inputCls, useToast } from '../components/ui';

function Table({ t, empty }) {
  return (
    <table className="rp-t">
      <colgroup>{t.widths.map((w, i) => <col key={i} style={w ? { width: `${w}mm` } : undefined} />)}</colgroup>
      <thead><tr>{t.head.map((h) => <th key={h}>{h}</th>)}</tr></thead>
      <tbody>
        {t.rows.length === 0 ? <tr><td colSpan={t.head.length} className="rp-empty">{empty}</td></tr>
          : t.rows.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j}>{c}</td>)}</tr>)}
      </tbody>
    </table>
  );
}

function ReportPaper({ m }) {
  let n = 0;
  const letter = () => String.fromCharCode(65 + n++);
  return (
    <article className="report-paper" aria-label="Pratinjau laporan">
      {m.school && <p className="rp-school">{m.school}</p>}
      <h1>{m.title}</h1>
      <table className="rp-id"><tbody>{m.identity.map(([k, v]) => <tr key={k}><th>{k}</th><td>:</td><td>{v}</td></tr>)}</tbody></table>
      <h2>{letter()}. Rekap Absensi</h2>
      <p className="rp-sum">{m.summary.map(([s, c]) => `${s}: ${c} hari`).join(',  ')}</p>
      <Table t={m.attendance} empty="Tidak ada catatan absensi pada periode ini." />
      {m.activities && (<><h2>{letter()}. Catatan Kegiatan</h2><Table t={m.activities} empty="Tidak ada kegiatan pada periode ini." /></>)}
      <p className="rp-date">{m.dateLine}</p>
      <div className="rp-sign">
        {m.signers.map((s) => (
          <div key={s.role}><p>{s.role}</p><div className="rp-gap" /><p><span className="rp-name">{s.name || '\u00a0'}</span></p></div>
        ))}
      </div>
      <p className="rp-note">{m.note}</p>
    </article>
  );
}

export default function Reports() {
  const profile = useProfile(), att = useAttendance(), acts = useActivities(), settings = useSettings();
  const { guard } = useToast();
  const [type, setType] = useState('monthly');
  const [date, setDate] = useState(toDateStr());
  const [month, setMonth] = useState(toDateStr().slice(0, 7));
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [busy, setBusy] = useState(false);

  const model = useMemo(() => {
    if (profile === undefined || !att || !acts || !settings) return null;
    const range = resolveRange(type, { date, month, from, to }, profile, att, acts);
    return buildReport({ type, range, profile, attendance: att, activities: acts, city: settings.city, monthLabel: month });
  }, [type, date, month, from, to, profile, att, acts, settings]);

  if (!model) return <Loading />;
  const [defFrom, defTo] = dataRange(profile, att, acts);
  const [rFrom, rTo] = [from || defFrom, to || defTo];
  const bad = type === 'attendance' && rFrom > rTo;
  const incomplete = !profile?.fullName || !profile?.school || !profile?.workplace;

  const pdf = async () => { setBusy(true); await guard(() => savePdf(model), 'PDF dibuat.'); setBusy(false); };

  return (
    <div>
      <div className="no-print">
        <PageHeader title="Laporan" lead="Pilih jenis laporan, periksa pratinjaunya, lalu unduh PDF atau cetak. Identitas diambil dari Profil."
          actions={<>
            <Button variant="outline" icon={Printer} disabled={bad} onClick={() => window.print()}>Cetak</Button>
            <Button icon={Download} disabled={bad || busy} onClick={pdf}>{busy ? 'Membuat PDF...' : 'Unduh PDF'}</Button>
          </>} />

        {incomplete && (
          <div className="mb-5"><Notice icon={TriangleAlert} tone="warn">Profil belum lengkap, sehingga identitas pada laporan masih kosong. <Link to="/profil" className="underline underline-offset-2">Lengkapi profil</Link>.</Notice></div>
        )}

        <div role="tablist" aria-label="Jenis laporan" className="flex gap-1 overflow-x-auto border-b border-line">
          {REPORT_TYPES.map((t) => (
            <button key={t.id} role="tab" aria-selected={type === t.id} type="button" onClick={() => setType(t.id)}
              className={cx('whitespace-nowrap border-b-2 px-4 py-2.5 text-sm', type === t.id ? 'border-wine-text text-ink' : 'border-transparent text-mute hover:text-ink')}>{t.label}</button>
          ))}
        </div>

        <div className="my-5 flex flex-wrap items-end gap-4">
          {(type === 'daily' || type === 'weekly') && <Field label={type === 'daily' ? 'Tanggal' : 'Tanggal dalam minggu itu (Senin sampai Minggu)'}><input type="date" className={inputCls} value={date} onChange={(e) => setDate(e.target.value || toDateStr())} /></Field>}
          {type === 'monthly' && <Field label="Bulan"><input type="month" className={inputCls} value={month} onChange={(e) => setMonth(e.target.value || toDateStr().slice(0, 7))} /></Field>}
          {type === 'attendance' && <>
            <Field label="Dari"><input type="date" className={inputCls} value={rFrom} onChange={(e) => setFrom(e.target.value)} /></Field>
            <Field label="Sampai"><input type="date" className={inputCls} value={rTo} onChange={(e) => setTo(e.target.value)} /></Field>
          </>}
          {type === 'full' && <p className="text-sm text-mute">Mencakup seluruh periode PKL pada profil{profile?.startDate ? '' : ', atau rentang data yang ada bila periode belum diisi'}.</p>}
        </div>
        {bad && <p className="mb-4 text-sm text-wine-text" role="alert">Tanggal akhir harus sama dengan atau setelah tanggal awal.</p>}
      </div>

      <div className="paper-scroll rounded-md bg-[#3a3a3e] p-3 md:p-6">
        <div className="paper-scale"><ReportPaper m={model} /></div>
      </div>
    </div>
  );
}
