import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { AppError } from '../lib/store';

export const cx = (...a) => a.filter(Boolean).join(' ');

const variants = {
  primary: 'bg-wine text-white hover:bg-wine-hi',
  outline: 'border border-line text-ink hover:bg-raised',
  ghost: 'text-mute hover:bg-raised hover:text-ink',
  danger: 'bg-[#8e2d2d] text-white hover:bg-[#a63a3a]',
};
export function Button({ variant = 'primary', icon: Icon, className, children, ...p }) {
  return (
    <button
      type="button"
      {...p}
      className={cx(
        'inline-flex items-center justify-center gap-2 rounded-md px-3.5 py-2 text-sm font-medium transition-colors disabled:pointer-events-none disabled:opacity-50',
        variants[variant], className,
      )}
    >
      {Icon && <Icon size={16} aria-hidden="true" />}
      {children}
    </button>
  );
}

export const inputCls =
  'w-full rounded-md border border-line bg-canvas px-3 py-2 text-sm text-ink placeholder:text-mute/70 focus:border-wine-text focus:outline-none';

export function Field({ label, hint, className, children }) {
  return (
    <label className={cx('block', className)}>
      <span className="mb-1.5 block text-sm font-medium text-ink">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-mute">{hint}</span>}
    </label>
  );
}

export function PageHeader({ title, lead, actions }) {
  return (
    <header className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b border-line pb-6">
      <div>
        <h1 className="font-serif text-4xl tracking-tight text-ink">{title}</h1>
        {lead && <p className="mt-2 max-w-xl text-sm leading-relaxed text-mute">{lead}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </header>
  );
}

export function Notice({ icon: Icon, tone = 'neutral', children }) {
  return (
    <div className={cx('flex gap-3 rounded-md border px-4 py-3 text-sm leading-relaxed', tone === 'warn' ? 'border-wine/60 bg-wine/10 text-ink' : 'border-line bg-panel text-mute')}>
      {Icon && <Icon size={18} className={cx('mt-0.5 shrink-0', tone === 'warn' ? 'text-wine-text' : 'text-mute')} aria-hidden="true" />}
      <div>{children}</div>
    </div>
  );
}

export function Empty({ title, children, action }) {
  return (
    <div className="rounded-md border border-dashed border-line px-6 py-10 text-center">
      <p className="font-serif text-xl text-ink">{title}</p>
      {children && <p className="mx-auto mt-1.5 max-w-sm text-sm text-mute">{children}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

const statusTone = { Hadir: 'text-ok', Izin: 'text-warn', Sakit: 'text-sick', Libur: 'text-mute' };
export const statusFill = { Hadir: 'bg-ok/15 text-ok', Izin: 'bg-warn/15 text-warn', Sakit: 'bg-sick/15 text-sick', Libur: 'bg-raised text-mute' };
export function StatusBadge({ status }) {
  return (
    <span className={cx('inline-flex items-center gap-1.5 text-sm font-medium', statusTone[status])}>
      <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden="true" />
      {status}
    </span>
  );
}

export const Loading = () => <p className="py-10 text-sm text-mute">Memuat data lokal...</p>;

export function Modal({ title, onClose, children, footer, wide }) {
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  const box = useRef(null);
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && closeRef.current();
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    box.current?.focus();
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, []);
  return (
    <div className="no-print fixed inset-0 z-50 flex items-end justify-center bg-black/65 sm:items-center sm:p-4" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div ref={box} tabIndex={-1} role="dialog" aria-modal="true" aria-label={title}
        className={cx('flex max-h-[92dvh] w-full flex-col rounded-t-xl border border-line bg-panel outline-none sm:rounded-lg', wide ? 'sm:max-w-2xl' : 'sm:max-w-lg')}>
        <header className="flex items-center justify-between gap-4 border-b border-line px-5 py-3.5">
          <h2 className="font-serif text-xl text-ink">{title}</h2>
          <button type="button" onClick={onClose} aria-label="Tutup" className="rounded-md p-1.5 text-mute hover:bg-raised hover:text-ink"><X size={18} /></button>
        </header>
        <div className="overflow-y-auto px-5 py-4">{children}</div>
        {footer && <footer className="flex flex-wrap justify-end gap-2 border-t border-line px-5 py-3">{footer}</footer>}
      </div>
    </div>
  );
}

export function Confirm({ title, children, confirmLabel = 'Lanjutkan', danger, onConfirm, onCancel, disabled }) {
  return (
    <Modal title={title} onClose={onCancel}
      footer={<><Button variant="outline" onClick={onCancel}>Batal</Button><Button variant={danger ? 'danger' : 'primary'} onClick={onConfirm} disabled={disabled}>{confirmLabel}</Button></>}>
      <div className="space-y-3 text-sm leading-relaxed text-mute">{children}</div>
    </Modal>
  );
}

const ToastCtx = createContext(null);
export const useToast = () => useContext(ToastCtx);

export function ToastProvider({ children }) {
  const [items, setItems] = useState([]);
  const notify = useCallback((message, type = 'ok') => {
    const id = Math.random();
    setItems((i) => [...i, { id, message, type }]);
    setTimeout(() => setItems((i) => i.filter((x) => x.id !== id)), type === 'error' ? 7000 : 3500);
  }, []);
  const guard = useCallback(async (fn, okMsg) => {
    try {
      const value = await fn();
      if (okMsg) notify(okMsg);
      return { ok: true, value };
    } catch (e) {
      const msg = e instanceof AppError ? e.message
        : e?.name === 'QuotaExceededError' ? 'Penyimpanan perangkat penuh. Ekspor backup, lalu kosongkan ruang penyimpanan.'
        : `Terjadi kesalahan: ${e?.message || e}`;
      notify(msg, 'error');
      return { ok: false };
    }
  }, [notify]);
  return (
    <ToastCtx.Provider value={{ notify, guard }}>
      {children}
      <div aria-live="polite" className="no-print pointer-events-none fixed inset-x-0 bottom-20 z-[60] flex flex-col items-center gap-2 px-4 md:bottom-6">
        {items.map((t) => (
          <div key={t.id} role={t.type === 'error' ? 'alert' : 'status'}
            className={cx('pointer-events-auto max-w-md rounded-md border px-4 py-2.5 text-sm shadow-lg', t.type === 'error' ? 'border-wine bg-[#3a1a22] text-ink' : 'border-line bg-raised text-ink')}>
            {t.message}
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}
