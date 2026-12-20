import { forwardRef, useEffect, useMemo, useRef, useState } from 'react';
import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import { createPortal } from 'react-dom';
import {
  AlertTriangle, ArrowDown, ArrowUp, Ban, Check, CheckCircle2, ChevronLeft, ChevronRight, CircleDashed, Clock, Info, Loader2, PencilLine, Undo2, X, XCircle,
} from 'lucide-react';
import { useI18n } from '@/i18n';
import { useToasts } from '@/store/store';

export const cx = (...a: (string | false | null | undefined)[]) => a.filter(Boolean).join(' ');
export type Icon = LucideIcon;

/* ------------------------------------------------------------------ Button */
const BTN = {
  primary: 'bg-brand-solid text-on-brand hover:bg-brand-strong',
  accent: 'bg-accent text-[#2a1500] hover:brightness-95',
  secondary: 'border border-line-strong bg-surface text-ink hover:bg-surface-2',
  subtle: 'bg-brand-soft text-brand-ink hover:brightness-95',
  ghost: 'text-muted hover:bg-surface-2 hover:text-ink',
  danger: 'bg-critical text-white hover:brightness-95',
};
const SIZE = { sm: 'h-8 gap-1.5 px-3 text-[13px]', md: 'h-10 gap-2 px-4 text-sm', lg: 'h-12 gap-2.5 px-6 text-base' };

interface BtnProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: keyof typeof BTN;
  size?: keyof typeof SIZE;
  icon?: Icon;
  loading?: boolean;
}
export const Button = forwardRef<HTMLButtonElement, BtnProps>(function Button(
  { variant = 'primary', size = 'md', icon: I, loading, className, children, disabled, type = 'button', ...rest },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled || loading}
      className={cx('inline-flex shrink-0 items-center justify-center rounded-md font-semibold transition disabled:cursor-not-allowed disabled:opacity-50', BTN[variant], SIZE[size], className)}
      {...rest}
    >
      {loading ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : I ? <I className="h-4 w-4 shrink-0" aria-hidden /> : null}
      {children}
    </button>
  );
});

export function IconButton({ icon: I, label, className, ...rest }: { icon: Icon; label: string } & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button type="button" aria-label={label} title={label} className={cx('inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md text-muted transition hover:bg-surface-2 hover:text-ink', className)} {...rest}>
      <I className="h-[18px] w-[18px]" aria-hidden />
    </button>
  );
}

/* ------------------------------------------------------------------- Panel */
export function Panel({ title, sub, actions, children, className, flush }: { title?: ReactNode; sub?: ReactNode; actions?: ReactNode; children: ReactNode; className?: string; flush?: boolean }) {
  return (
    <section className={cx('rounded-lg border border-line bg-surface', className)}>
      {(title || actions) && (
        <header className="flex flex-wrap items-start justify-between gap-3 border-b border-line px-5 py-3.5">
          <div className="min-w-0">
            <h3 className="text-base leading-snug">{title}</h3>
            {sub && <p className="mt-0.5 text-[13px] text-muted">{sub}</p>}
          </div>
          {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
        </header>
      )}
      <div className={flush ? '' : 'p-5'}>{children}</div>
    </section>
  );
}

export function PageHeader({ title, sub, actions, back }: { title: ReactNode; sub?: ReactNode; actions?: ReactNode; back?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        {back}
        <h1 className="display text-2xl leading-tight sm:text-[28px]">{title}</h1>
        {sub && <p className="mt-1 max-w-[70ch] text-muted">{sub}</p>}
      </div>
      {actions && <div className="no-print flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

/* ------------------------------------------------------------------ Badges */
export type Tone = 'neutral' | 'brand' | 'good' | 'warn' | 'serious' | 'critical' | 'accent';
const TONE: Record<Tone, string> = {
  neutral: 'bg-surface-2 text-muted',
  brand: 'bg-brand-soft text-brand-ink',
  good: 'bg-good-soft text-good-ink',
  warn: 'bg-warn-soft text-warn-ink',
  serious: 'bg-serious-soft text-serious-ink',
  critical: 'bg-critical-soft text-critical-ink',
  accent: 'bg-accent-soft text-accent-ink',
};
export function Badge({ tone = 'neutral', icon: I, children, className }: { tone?: Tone; icon?: Icon; children: ReactNode; className?: string }) {
  return (
    <span className={cx('inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-semibold', TONE[tone], className)}>
      {I && <I className="h-3.5 w-3.5" aria-hidden />}
      {children}
    </span>
  );
}

// One vocabulary of states for the whole product: tone + icon + label key.
const STATUS: Record<string, [Tone, Icon]> = {
  draft: ['neutral', PencilLine], submitted: ['brand', Clock], approved: ['good', CheckCircle2], amend_requested: ['warn', AlertTriangle], rejected: ['critical', XCircle],
  paid: ['good', Check], partial: ['warn', CircleDashed], unpaid: ['neutral', CircleDashed], overdue: ['critical', AlertTriangle],
  success: ['good', Check], pending: ['warn', Clock], failed: ['critical', XCircle], refunded: ['neutral', Undo2],
  active: ['good', Check], suspended: ['critical', Ban],
  open: ['brand', Info], in_progress: ['warn', Clock], resolved: ['good', Check],
  settled: ['good', CheckCircle2], filed: ['brand', Clock], action: ['warn', AlertTriangle], due: ['accent', Clock], missed: ['critical', XCircle],
  low: ['good', Check], medium: ['warn', AlertTriangle], high: ['critical', AlertTriangle],
  reconciled: ['good', Check], unreconciled: ['neutral', CircleDashed], verified: ['good', Check],
};
export const statusTone = (s: string): Tone => STATUS[s]?.[0] ?? 'neutral';
export function StatusBadge({ status, label }: { status: string; label?: string }) {
  const { t } = useI18n();
  const [tone, I] = STATUS[status] ?? ['neutral', Info];
  return <Badge tone={tone} icon={I}>{label ?? t(`st.${status}`)}</Badge>;
}

const STAMP_TONE: Record<Tone, string> = { neutral: 'text-muted', brand: 'text-brand', good: 'text-good-ink', warn: 'text-warn-ink', serious: 'text-serious-ink', critical: 'text-critical-ink', accent: 'text-accent-ink' };
export function Stamp({ status, label, className, animate }: { status: string; label?: string; className?: string; animate?: boolean }) {
  const { t } = useI18n();
  return <span className={cx('stamp text-sm', STAMP_TONE[statusTone(status)], animate && 'animate-stamp', className)}>{label ?? t(`st.${status}`)}</span>;
}

/* ------------------------------------------------------------------- Forms */
export function Field({ label, hint, error, children, className }: { label: ReactNode; hint?: ReactNode; error?: string | false; children: ReactNode; className?: string }) {
  return (
    <label className={cx('block', className)}>
      <span className="mb-1.5 block text-[13px] font-semibold text-ink">{label}</span>
      {children}
      {error ? <span className="mt-1 block text-[13px] font-medium text-critical-ink">{error}</span> : hint ? <span className="mt-1 block text-[13px] text-muted">{hint}</span> : null}
    </label>
  );
}

const nf = new Intl.NumberFormat('en-LK');
export function MoneyInput({ value, onChange, className, ...rest }: { value: number; onChange: (n: number) => void } & Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange'>) {
  const { cur } = useI18n();
  return (
    <div className="relative">
      <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-[13px] font-semibold text-faint">{cur}</span>
      <input
        inputMode="numeric"
        className={cx('field pl-12 text-right font-semibold tabular-nums', className)}
        value={value ? nf.format(value) : ''}
        placeholder="0"
        onChange={(e) => onChange(Number(e.target.value.replace(/[^\d]/g, '').slice(0, 13)) || 0)}
        {...rest}
      />
    </div>
  );
}

export function Seg<T extends string>({ value, onChange, options, className }: { value: T; onChange: (v: T) => void; options: { value: T; label: ReactNode }[]; className?: string }) {
  return (
    <div role="radiogroup" className={cx('inline-flex rounded-md border border-line-strong bg-surface-2 p-0.5', className)}>
      {options.map((o) => (
        <button key={o.value} type="button" role="radio" aria-checked={value === o.value} onClick={() => onChange(o.value)}
          className={cx('rounded-[5px] px-3 py-1.5 text-[13px] font-semibold transition', value === o.value ? 'bg-surface text-ink shadow-sm' : 'text-muted hover:text-ink')}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Switch({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: ReactNode }) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-4 py-2">
      <span className="text-sm">{label}</span>
      <button type="button" role="switch" aria-checked={checked} onClick={() => onChange(!checked)}
        className={cx('relative h-6 w-11 shrink-0 rounded-full transition', checked ? 'bg-brand-solid' : 'bg-line-strong')}>
        <span className={cx('absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all', checked ? 'left-[22px]' : 'left-0.5')} />
      </button>
    </label>
  );
}

/* ---------------------------------------------------------------- Overlays */
function useEscape(onClose: () => void) {
  useEffect(() => {
    const h = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', h);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', h);
      document.body.style.overflow = prev;
    };
  }, [onClose]);
}

export function Modal({ title, children, footer, onClose, wide }: { title: ReactNode; children: ReactNode; footer?: ReactNode; onClose: () => void; wide?: boolean }) {
  const { t } = useI18n();
  useEscape(onClose);
  return createPortal(
    <div className="no-print fixed inset-0 z-50 flex items-end justify-center bg-[rgb(18_14_48/0.55)] p-0 sm:items-center sm:p-6" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div role="dialog" aria-modal="true" className={cx('flex max-h-[92vh] w-full animate-pop-in flex-col rounded-t-2xl bg-surface shadow-pop sm:rounded-xl', wide ? 'sm:max-w-2xl' : 'sm:max-w-lg')}>
        <header className="flex items-center justify-between gap-4 border-b border-line px-5 py-3.5">
          <h2 className="text-lg leading-snug">{title}</h2>
          <IconButton icon={X} label={t('c.close')} onClick={onClose} />
        </header>
        <div className="overflow-y-auto p-5">{children}</div>
        {footer && <footer className="flex flex-wrap justify-end gap-2 border-t border-line px-5 py-3.5">{footer}</footer>}
      </div>
    </div>,
    document.body,
  );
}

export function Drawer({ title, sub, children, footer, onClose }: { title: ReactNode; sub?: ReactNode; children: ReactNode; footer?: ReactNode; onClose: () => void }) {
  const { t } = useI18n();
  useEscape(onClose);
  return createPortal(
    <div className="no-print fixed inset-0 z-50 flex justify-end bg-[rgb(18_14_48/0.5)]" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <aside role="dialog" aria-modal="true" className="flex h-full w-full max-w-2xl animate-slide-in flex-col bg-bg shadow-pop">
        <header className="flex items-start justify-between gap-4 border-b border-line bg-surface px-5 py-4">
          <div className="min-w-0">
            <h2 className="text-lg leading-snug">{title}</h2>
            {sub && <div className="mt-0.5 text-[13px] text-muted">{sub}</div>}
          </div>
          <IconButton icon={X} label={t('c.close')} onClick={onClose} />
        </header>
        <div className="flex-1 space-y-5 overflow-y-auto p-5">{children}</div>
        {footer && <footer className="flex flex-wrap justify-end gap-2 border-t border-line bg-surface px-5 py-3.5">{footer}</footer>}
      </aside>
    </div>,
    document.body,
  );
}

export function Menu({ trigger, children, align = 'right' }: { trigger: (open: boolean) => ReactNode; children: (close: () => void) => ReactNode; align?: 'left' | 'right' }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const h = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const k = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', h);
    document.addEventListener('keydown', k);
    return () => {
      document.removeEventListener('mousedown', h);
      document.removeEventListener('keydown', k);
    };
  }, [open]);
  return (
    <div ref={ref} className="relative">
      <div onClick={() => setOpen((o) => !o)}>{trigger(open)}</div>
      {open && (
        <div className={cx('absolute top-full z-40 mt-2 min-w-[15rem] animate-pop-in rounded-lg border border-line bg-surface p-1.5 shadow-pop', align === 'right' ? 'right-0' : 'left-0')}>
          {children(() => setOpen(false))}
        </div>
      )}
    </div>
  );
}
export function MenuItem({ icon: I, children, onClick, active, tone }: { icon?: Icon; children: ReactNode; onClick?: () => void; active?: boolean; tone?: 'critical' }) {
  return (
    <button type="button" onClick={onClick} className={cx('flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-left text-sm transition hover:bg-surface-2', active && 'bg-brand-soft font-semibold text-brand-ink', tone === 'critical' && 'text-critical-ink')}>
      {I && <I className="h-4 w-4 shrink-0" aria-hidden />}
      <span className="min-w-0 flex-1">{children}</span>
      {active && <Check className="h-4 w-4" aria-hidden />}
    </button>
  );
}

/* -------------------------------------------------------------------- Tabs */
export function Tabs<T extends string>({ tabs, value, onChange }: { tabs: { id: T; label: ReactNode; count?: number }[]; value: T; onChange: (v: T) => void }) {
  return (
    <div role="tablist" className="no-print -mb-px flex gap-1 overflow-x-auto border-b border-line">
      {tabs.map((tab) => (
        <button key={tab.id} role="tab" type="button" aria-selected={value === tab.id} onClick={() => onChange(tab.id)}
          className={cx('flex shrink-0 items-center gap-2 border-b-2 px-3 py-2.5 text-sm font-semibold transition', value === tab.id ? 'border-brand text-brand' : 'border-transparent text-muted hover:text-ink')}>
          {tab.label}
          {tab.count !== undefined && <span className={cx('rounded-full px-1.5 text-xs', value === tab.id ? 'bg-brand-soft text-brand-ink' : 'bg-surface-2 text-muted')}>{tab.count}</span>}
        </button>
      ))}
    </div>
  );
}

/* --------------------------------------------------------------- DataTable */
export interface Column<T> {
  id: string;
  header: ReactNode;
  cell: (row: T) => ReactNode;
  sort?: (row: T) => number | string;
  align?: 'right';
  className?: string;
}
export function DataTable<T>({
  rows, columns, rowId, onRowClick, pageSize = 10, empty, initialSort, selected, onSelect, selectable,
}: {
  rows: T[]; columns: Column<T>[]; rowId: (row: T) => string; onRowClick?: (row: T) => void; pageSize?: number; empty?: ReactNode;
  initialSort?: { id: string; dir: 'asc' | 'desc' }; selected?: Set<string>; onSelect?: (s: Set<string>) => void; selectable?: (row: T) => boolean;
}) {
  const { t } = useI18n();
  const [sort, setSort] = useState(initialSort);
  const [page, setPage] = useState(0);
  const sorted = useMemo(() => {
    const col = sort && columns.find((c) => c.id === sort.id);
    if (!col?.sort) return rows;
    const dir = sort!.dir === 'asc' ? 1 : -1;
    return [...rows].sort((a, b) => {
      const x = col.sort!(a);
      const y = col.sort!(b);
      return (typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y))) * dir;
    });
  }, [rows, sort, columns]);
  const pages = Math.max(1, Math.ceil(sorted.length / pageSize));
  const p = Math.min(page, pages - 1);
  const view = sorted.slice(p * pageSize, (p + 1) * pageSize);
  useEffect(() => {
    setPage(0);
  }, [rows.length]);

  if (!rows.length) return <>{empty ?? <EmptyState title={t('c.noResults')} />}</>;
  const pickable = view.filter((r) => !selectable || selectable(r));
  const allOn = !!selected && pickable.length > 0 && pickable.every((r) => selected.has(rowId(r)));
  return (
    <div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[640px] border-collapse text-sm">
          <thead>
            <tr className="border-b border-line text-left text-[13px] text-muted">
              {onSelect && (
                <th className="w-10 py-2.5 pl-5">
                  <input type="checkbox" aria-label={t('c.selectAll')} checked={allOn} onChange={() => {
                    const next = new Set(selected);
                    pickable.forEach((r) => (allOn ? next.delete(rowId(r)) : next.add(rowId(r))));
                    onSelect(next);
                  }} />
                </th>
              )}
              {columns.map((c) => {
                const on = sort?.id === c.id;
                return (
                  <th key={c.id} scope="col" className={cx('whitespace-nowrap px-3 py-2.5 font-semibold first:pl-5 last:pr-5', c.align === 'right' && 'text-right')} aria-sort={on ? (sort!.dir === 'asc' ? 'ascending' : 'descending') : undefined}>
                    {c.sort ? (
                      <button type="button" className={cx('inline-flex items-center gap-1 hover:text-ink', on && 'text-ink')} onClick={() => setSort({ id: c.id, dir: on && sort!.dir === 'desc' ? 'asc' : 'desc' })}>
                        {c.header}
                        {on ? sort!.dir === 'asc' ? <ArrowUp className="h-3.5 w-3.5" /> : <ArrowDown className="h-3.5 w-3.5" /> : null}
                      </button>
                    ) : c.header}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {view.map((row) => {
              const id = rowId(row);
              return (
                <tr key={id} onClick={onRowClick ? () => onRowClick(row) : undefined} className={cx('border-b border-line last:border-0', onRowClick && 'cursor-pointer hover:bg-surface-2/70', selected?.has(id) && 'bg-brand-soft/50')}>
                  {onSelect && (
                    <td className="py-3 pl-5" onClick={(e) => e.stopPropagation()}>
                      {(!selectable || selectable(row)) && (
                        <input type="checkbox" aria-label={t('c.select')} checked={!!selected?.has(id)} onChange={() => {
                          const next = new Set(selected);
                          next.has(id) ? next.delete(id) : next.add(id);
                          onSelect(next);
                        }} />
                      )}
                    </td>
                  )}
                  {columns.map((c) => (
                    <td key={c.id} className={cx('px-3 py-3 align-middle first:pl-5 last:pr-5', c.align === 'right' && 'text-right tabular-nums', c.className)}>{c.cell(row)}</td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {sorted.length > pageSize && (
        <div className="no-print flex items-center justify-between gap-3 border-t border-line px-5 py-2.5 text-[13px] text-muted">
          <span>{t('c.showing', { from: p * pageSize + 1, to: Math.min(sorted.length, (p + 1) * pageSize), total: sorted.length })}</span>
          <div className="flex items-center gap-1">
            <IconButton icon={ChevronLeft} label={t('c.prev')} disabled={p === 0} onClick={() => setPage(p - 1)} className="disabled:opacity-40" />
            <span className="px-1 tabular-nums">{p + 1} / {pages}</span>
            <IconButton icon={ChevronRight} label={t('c.next')} disabled={p >= pages - 1} onClick={() => setPage(p + 1)} className="disabled:opacity-40" />
          </div>
        </div>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------- Misc */
export function EmptyState({ icon: I, title, text, action }: { icon?: Icon; title: ReactNode; text?: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center px-6 py-12 text-center">
      {I && <span className="mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-surface-2 text-muted"><I className="h-5 w-5" aria-hidden /></span>}
      <p className="font-semibold">{title}</p>
      {text && <p className="mt-1 max-w-sm text-sm text-muted">{text}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export interface Stat { label: ReactNode; value: ReactNode; sub?: ReactNode; icon?: Icon; tone?: Tone }
/** Headline figures as one ruled ledger band rather than a row of cards. */
export function StatBand({ items, cols = 4 }: { items: Stat[]; cols?: 3 | 4 | 5 }) {
  const grid = cols === 5 ? 'sm:grid-cols-3 xl:grid-cols-5' : cols === 3 ? 'sm:grid-cols-3' : 'sm:grid-cols-2 xl:grid-cols-4';
  return (
    <div className={cx('grid grid-cols-1 gap-px overflow-hidden rounded-lg border border-line bg-line', grid)}>
      {items.map((s, i) => (
        <div key={i} className="bg-surface px-5 py-4">
          <div className="flex items-center gap-2 text-[13px] font-semibold text-muted">
            {s.icon && <s.icon className={cx('h-4 w-4', s.tone && STAMP_TONE[s.tone])} aria-hidden />}
            {s.label}
          </div>
          <div className="display mt-1.5 text-2xl font-bold leading-tight tabular-nums">{s.value}</div>
          {s.sub && <div className="mt-1 text-[13px] text-muted">{s.sub}</div>}
        </div>
      ))}
    </div>
  );
}

const METER: Record<Tone, string> = { neutral: 'bg-faint', brand: 'bg-brand', good: 'bg-good', warn: 'bg-warn', serious: 'bg-serious', critical: 'bg-critical', accent: 'bg-accent' };
export function Meter({ value, tone = 'brand', className }: { value: number; tone?: Tone; className?: string }) {
  return (
    <div className={cx('h-1.5 overflow-hidden rounded-full bg-surface-2', className)} role="meter" aria-valuenow={Math.round(value * 100)} aria-valuemin={0} aria-valuemax={100}>
      <div className={cx('h-full rounded-full transition-all', METER[tone])} style={{ width: `${Math.min(100, Math.max(0, value * 100))}%` }} />
    </div>
  );
}

export function Avatar({ name, className }: { name: string; className?: string }) {
  const initials = name.split(/\s+/).filter((w) => /^[A-Za-z]/.test(w)).slice(0, 2).map((w) => w[0]).join('').toUpperCase() || '•';
  return <span className={cx('inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-soft text-[13px] font-bold text-brand-ink', className)} aria-hidden>{initials}</span>;
}

export function Callout({ tone = 'brand', icon: I = Info, title, children, action, className }: { tone?: Tone; icon?: Icon; title?: ReactNode; children?: ReactNode; action?: ReactNode; className?: string }) {
  return (
    <div className={cx('flex flex-wrap items-start gap-3 rounded-lg px-4 py-3', TONE[tone], className)}>
      <I className="mt-0.5 h-5 w-5 shrink-0" aria-hidden />
      <div className="min-w-[13rem] flex-1 text-sm">
        {title && <p className="font-bold">{title}</p>}
        {children && <div className={cx(!!title && 'mt-0.5')}>{children}</div>}
      </div>
      {action}
    </div>
  );
}

export function KeyVal({ items, cols = 2 }: { items: [ReactNode, ReactNode][]; cols?: 1 | 2 | 3 }) {
  return (
    <dl className={cx('grid gap-x-6 gap-y-3.5', cols === 3 ? 'sm:grid-cols-3' : cols === 2 ? 'sm:grid-cols-2' : '')}>
      {items.map(([k, v], i) => (
        <div key={i} className="min-w-0">
          <dt className="text-[13px] text-muted">{k}</dt>
          <dd className="mt-0.5 break-words font-semibold">{v}</dd>
        </div>
      ))}
    </dl>
  );
}

export function Timeline({ items }: { items: { at: string; title: ReactNode; text?: ReactNode; tone?: Tone }[] }) {
  const { dateTime } = useI18n();
  return (
    <ol className="space-y-4">
      {items.map((it, i) => (
        <li key={i} className="relative flex gap-3">
          {i < items.length - 1 && <span className="absolute left-[5px] top-4 h-full w-px bg-line-strong" aria-hidden />}
          <span className={cx('relative mt-1.5 h-[11px] w-[11px] shrink-0 rounded-full ring-4 ring-surface', METER[it.tone ?? 'brand'])} aria-hidden />
          <div className="min-w-0">
            <p className="text-sm font-semibold">{it.title}</p>
            {it.text && <p className="mt-0.5 text-sm text-muted">{it.text}</p>}
            <p className="mt-0.5 text-xs text-faint">{dateTime(it.at)}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}

export function SearchInput({ value, onChange, placeholder, className }: { value: string; onChange: (v: string) => void; placeholder?: string; className?: string }) {
  return <input type="search" value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} className={cx('field h-9 w-full sm:w-64', className)} />;
}

export function Toaster() {
  const { items, drop } = useToasts();
  return createPortal(
    <div className="no-print pointer-events-none fixed inset-x-0 bottom-4 z-[60] flex flex-col items-center gap-2 px-4" role="status" aria-live="polite">
      {items.map((it) => (
        <button key={it.id} onClick={() => drop(it.id)} className="pointer-events-auto flex max-w-md animate-pop-in items-center gap-2.5 rounded-lg bg-side px-4 py-3 text-left text-sm font-semibold text-white shadow-pop">
          {it.tone === 'critical' ? <XCircle className="h-5 w-5 shrink-0 text-critical" /> : it.tone === 'info' ? <Info className="h-5 w-5 shrink-0 text-side-muted" /> : <CheckCircle2 className="h-5 w-5 shrink-0 text-good" />}
          {it.text}
        </button>
      ))}
    </div>,
    document.body,
  );
}

/** Inline SVG filter that roughens the edges of stamp marks. Render once. */
export function StampFilter() {
  return (
    <svg width="0" height="0" className="absolute" aria-hidden>
      <filter id="stamp-rough" x="-5%" y="-10%" width="110%" height="120%">
        <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="4" result="n" />
        <feDisplacementMap in="SourceGraphic" in2="n" scale="1.6" />
      </filter>
    </svg>
  );
}
