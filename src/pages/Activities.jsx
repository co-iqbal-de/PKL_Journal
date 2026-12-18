import { useMemo, useState } from 'react';
import { ChevronRight, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { useActivities } from '../hooks';
import { DEFAULT_CATEGORIES, saveActivity, deleteActivity } from '../lib/store';
import { toDateStr, fmtLong } from '../lib/date';
import { Button, Confirm, Empty, Field, Loading, Modal, PageHeader, inputCls, useToast } from '../components/ui';

const blank = () => ({ date: toDateStr(), title: '', category: '', description: '', result: '', obstacle: '', solution: '' });

function ActivityForm({ initial, categories, onClose }) {
  const { guard } = useToast();
  const [f, setF] = useState({ ...blank(), ...initial });
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const save = async () => { const r = await guard(() => saveActivity(f, initial.id), 'Kegiatan disimpan.'); if (r.ok) onClose(); };
  return (
    <Modal title={initial.id ? 'Ubah kegiatan' : 'Tambah kegiatan'} wide onClose={onClose}
      footer={<><Button variant="outline" onClick={onClose}>Batal</Button><Button onClick={save}>Simpan</Button></>}>
      <div className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Tanggal"><input type="date" className={inputCls} value={f.date} onChange={set('date')} /></Field>
          <Field label="Kategori">
            <input list="cat-list" className={inputCls} value={f.category} onChange={set('category')} placeholder="Pilih atau ketik sendiri" />
            <datalist id="cat-list">{categories.map((c) => <option key={c} value={c} />)}</datalist>
          </Field>
        </div>
        <Field label="Judul"><input className={inputCls} value={f.title} onChange={set('title')} placeholder="Ringkasan singkat kegiatan" /></Field>
        <Field label="Deskripsi"><textarea rows={4} className={inputCls} value={f.description} onChange={set('description')} placeholder="Apa yang Anda kerjakan?" /></Field>
        <Field label="Hasil"><textarea rows={2} className={inputCls} value={f.result} onChange={set('result')} /></Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Kendala"><textarea rows={3} className={inputCls} value={f.obstacle} onChange={set('obstacle')} /></Field>
          <Field label="Solusi"><textarea rows={3} className={inputCls} value={f.solution} onChange={set('solution')} /></Field>
        </div>
      </div>
    </Modal>
  );
}

const Block = ({ label, text }) => (
  <div>
    <dt className="text-xs text-mute">{label}</dt>
    <dd className="mt-0.5 whitespace-pre-line text-sm leading-relaxed text-ink">{text || '-'}</dd>
  </div>
);

export default function Activities() {
  const acts = useActivities();
  const { guard } = useToast();
  const [q, setQ] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [cat, setCat] = useState('');
  const [form, setForm] = useState(null);
  const [view, setView] = useState(null);
  const [del, setDel] = useState(null);

  const categories = useMemo(() => [...new Set([...DEFAULT_CATEGORIES, ...(acts || []).map((a) => a.category).filter(Boolean)])], [acts]);
  const used = useMemo(() => [...new Set((acts || []).map((a) => a.category).filter(Boolean))].sort(), [acts]);

  const groups = useMemo(() => {
    if (!acts) return [];
    const needle = q.trim().toLowerCase();
    const list = acts
      .filter((a) => (!from || a.date >= from) && (!to || a.date <= to) && (!cat || a.category === cat))
      .filter((a) => !needle || [a.title, a.category, a.description, a.result, a.obstacle, a.solution].join(' ').toLowerCase().includes(needle))
      .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt));
    const m = new Map();
    list.forEach((a) => m.set(a.date, [...(m.get(a.date) || []), a]));
    return [...m.entries()];
  }, [acts, q, from, to, cat]);

  if (!acts) return <Loading />;
  const total = groups.reduce((n, [, l]) => n + l.length, 0);
  const filtered = q || from || to || cat;

  return (
    <div>
      <PageHeader title="Kegiatan" lead="Catat apa yang dikerjakan setiap hari, termasuk kendala dan solusinya. Satu hari boleh memiliki beberapa kegiatan."
        actions={<Button icon={Plus} onClick={() => setForm({})}>Tambah kegiatan</Button>} />

      <div className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-[1fr_9rem_9rem_12rem_auto]">
        <div className="relative sm:col-span-2 lg:col-span-1">
          <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-mute" aria-hidden="true" />
          <input className={`${inputCls} pl-9`} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cari judul, uraian, hasil, kendala" aria-label="Cari kegiatan" />
        </div>
        <input type="date" className={inputCls} value={from} onChange={(e) => setFrom(e.target.value)} aria-label="Dari tanggal" />
        <input type="date" className={inputCls} value={to} onChange={(e) => setTo(e.target.value)} aria-label="Sampai tanggal" />
        <select className={inputCls} value={cat} onChange={(e) => setCat(e.target.value)} aria-label="Kategori">
          <option value="">Semua kategori</option>
          {used.map((c) => <option key={c}>{c}</option>)}
        </select>
        <Button variant="ghost" disabled={!filtered} onClick={() => { setQ(''); setFrom(''); setTo(''); setCat(''); }}>Reset</Button>
      </div>

      {acts.length === 0 ? (
        <Empty title="Belum ada kegiatan" action={<Button icon={Plus} onClick={() => setForm({})}>Tambah kegiatan pertama</Button>}>
          Mulai dari kegiatan hari ini. Isinya akan masuk otomatis ke laporan.
        </Empty>
      ) : total === 0 ? (
        <Empty title="Tidak ada yang cocok">Ubah kata kunci atau rentang tanggal, atau tekan Reset.</Empty>
      ) : (
        <>
          <p className="mb-2 text-sm text-mute">{total} kegiatan{filtered ? ' sesuai filter' : ''}</p>
          <div className="space-y-8">
            {groups.map(([date, list]) => (
              <section key={date} aria-label={fmtLong(date)}>
                <h2 className="border-b border-line pb-2 font-serif text-xl text-ink">{fmtLong(date)}</h2>
                <ul className="divide-y divide-line">
                  {list.map((a) => (
                    <li key={a.id}>
                      <button type="button" onClick={() => setView(a)} className="flex w-full items-start justify-between gap-4 py-3 text-left hover:bg-raised/40">
                        <span className="min-w-0">
                          <span className="block text-sm font-medium text-ink">{a.title}</span>
                          <span className="block text-xs text-wine-text">{a.category}</span>
                          <span className="mt-1 line-clamp-2 block text-sm text-mute">{a.description}</span>
                        </span>
                        <ChevronRight size={16} className="mt-1 shrink-0 text-mute" aria-hidden="true" />
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        </>
      )}

      {form && <ActivityForm key={form.id || 'new'} initial={form} categories={categories} onClose={() => setForm(null)} />}
      {view && (
        <Modal title={view.title} wide onClose={() => setView(null)}
          footer={<>
            <Button variant="outline" icon={Trash2} onClick={() => { setDel(view); setView(null); }}>Hapus</Button>
            <Button icon={Pencil} onClick={() => { setForm(view); setView(null); }}>Ubah</Button>
          </>}>
          <p className="mb-4 text-sm text-mute">{fmtLong(view.date)}, <span className="text-wine-text">{view.category}</span></p>
          <dl className="space-y-4">
            <Block label="Deskripsi" text={view.description} />
            <Block label="Hasil" text={view.result} />
            <Block label="Kendala" text={view.obstacle} />
            <Block label="Solusi" text={view.solution} />
          </dl>
        </Modal>
      )}
      {del && (
        <Confirm title="Hapus kegiatan?" danger confirmLabel="Hapus" onCancel={() => setDel(null)}
          onConfirm={async () => { await guard(() => deleteActivity(del.id), 'Kegiatan dihapus.'); setDel(null); }}>
          <p>Kegiatan "{del.title}" tanggal {fmtLong(del.date)} akan dihapus dari perangkat ini.</p>
        </Confirm>
      )}
    </div>
  );
}
