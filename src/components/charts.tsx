// Chart building blocks. Colours come from the validated series tokens in
// index.css (--c1…--c4): violet = digital, orange = hotel, everywhere.
import { useState } from 'react';
import type { ReactNode } from 'react';
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { BarChart3, Table2 } from 'lucide-react';
import { useI18n } from '@/i18n';
import { IconButton, Panel, cx } from './ui';

export interface Series { key: string; label: string; color: string }
export const useSectorSeries = (): Series[] => {
  const { t } = useI18n();
  return [
    { key: 'digital', label: t('sector.digital'), color: 'var(--c1)' },
    { key: 'hotel', label: t('sector.hotel'), color: 'var(--c2)' },
  ];
};

export function Legend({ series, className }: { series: { label: string; color: string }[]; className?: string }) {
  return (
    <ul className={cx('flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] text-muted', className)}>
      {series.map((s) => (
        <li key={s.label} className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-[3px]" style={{ background: s.color }} aria-hidden />
          {s.label}
        </li>
      ))}
    </ul>
  );
}

function Tip({ active, payload, label, series, fmt }: { active?: boolean; payload?: { dataKey: string; value: number }[]; label?: string; series: Series[]; fmt: (n: number) => string }) {
  if (!active || !payload?.length) return null;
  const total = payload.reduce((s, p) => s + (p.value || 0), 0);
  return (
    <div className="rounded-lg border border-line bg-surface px-3 py-2 text-[13px] shadow-pop">
      <p className="mb-1 font-bold text-ink">{label}</p>
      {payload.map((p) => {
        const s = series.find((x) => x.key === p.dataKey);
        return (
          <p key={p.dataKey} className="flex items-center justify-between gap-5 text-muted">
            <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-[2px]" style={{ background: s?.color }} />{s?.label}</span>
            <span className="font-semibold tabular-nums text-ink">{fmt(p.value)}</span>
          </p>
        );
      })}
      {payload.length > 1 && <p className="mt-1 flex justify-between gap-5 border-t border-line pt-1 font-bold text-ink"><span>Σ</span><span className="tabular-nums">{fmt(total)}</span></p>}
    </div>
  );
}

const tick = { fill: 'rgb(var(--muted))', fontSize: 12 };

export function TrendChart({ data, series, kind = 'area', fmt, axisFmt, height = 260 }: {
  data: Record<string, string | number>[]; series: Series[]; kind?: 'area' | 'bar' | 'stack'; fmt: (n: number) => string; axisFmt?: (n: number) => string; height?: number;
}) {
  const common = (
    <>
      <CartesianGrid stroke="var(--grid)" vertical={false} />
      <XAxis dataKey="label" tickLine={false} axisLine={false} tick={tick} tickMargin={8} minTickGap={12} />
      <YAxis tickFormatter={axisFmt ?? fmt} tickLine={false} axisLine={false} tick={tick} width={62} />
      <Tooltip content={<Tip series={series} fmt={fmt} />} cursor={kind === 'area' ? { stroke: 'rgb(var(--line-strong))' } : { fill: 'rgb(var(--surface-2))' }} />
    </>
  );
  return (
    <ResponsiveContainer width="100%" height={height}>
      {kind === 'area' ? (
        <AreaChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          {common}
          {series.map((s) => (
            <Area key={s.key} type="monotone" dataKey={s.key} stroke={s.color} strokeWidth={2} fill={s.color} fillOpacity={0.1} dot={false} activeDot={{ r: 4, stroke: 'rgb(var(--surface))', strokeWidth: 2 }} isAnimationActive={false} />
          ))}
        </AreaChart>
      ) : (
        <BarChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }} barCategoryGap="28%" barGap={2}>
          {common}
          {series.map((s, i) => (
            <Bar key={s.key} dataKey={s.key} stackId={kind === 'stack' ? 'a' : undefined} fill={s.color} maxBarSize={30} stroke="rgb(var(--surface))" strokeWidth={kind === 'stack' ? 2 : 0}
              radius={kind === 'stack' ? (i === series.length - 1 ? [4, 4, 0, 0] : [0, 0, 0, 0]) : [4, 4, 0, 0]} isAnimationActive={false} />
          ))}
        </BarChart>
      )}
    </ResponsiveContainer>
  );
}

/** Panel with a chart and an accessible table view of the same numbers. */
export function ChartCard({ title, sub, series, table, children, actions, className }: {
  title: ReactNode; sub?: ReactNode; series?: { label: string; color: string }[]; table?: { head: string[]; rows: (string | number)[][] }; children: ReactNode; actions?: ReactNode; className?: string;
}) {
  const { t } = useI18n();
  const [asTable, setAsTable] = useState(false);
  return (
    <Panel
      title={title}
      sub={sub}
      className={className}
      actions={
        <>
          {actions}
          {table && <IconButton icon={asTable ? BarChart3 : Table2} label={t(asTable ? 'c.viewChart' : 'c.viewTable')} onClick={() => setAsTable((v) => !v)} className="no-print" />}
        </>
      }
    >
      {series && series.length > 1 && !asTable && <Legend series={series} className="mb-3" />}
      {asTable && table ? (
        <div className="max-h-80 overflow-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-line text-left text-[13px] text-muted">
                {table.head.map((h, i) => <th key={i} className={cx('px-2 py-2 font-semibold', i > 0 && 'text-right')}>{h}</th>)}
              </tr>
            </thead>
            <tbody>
              {table.rows.map((r, i) => (
                <tr key={i} className="border-b border-line last:border-0">
                  {r.map((c, j) => <td key={j} className={cx('px-2 py-2', j > 0 && 'text-right tabular-nums')}>{c}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : children}
    </Panel>
  );
}

export function Donut({ data, center, size = 168 }: { data: { label: string; value: number; color: string }[]; center?: ReactNode; size?: number }) {
  const { num } = useI18n();
  const total = data.reduce((s, d) => s + d.value, 0) || 1;
  return (
    <div className="flex flex-wrap items-center gap-6">
      <div className="relative shrink-0" style={{ width: size, height: size }}>
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie data={data} dataKey="value" nameKey="label" innerRadius="66%" outerRadius="100%" paddingAngle={2} stroke="rgb(var(--surface))" strokeWidth={2} isAnimationActive={false}>
              {data.map((d) => <Cell key={d.label} fill={d.color} />)}
            </Pie>
          </PieChart>
        </ResponsiveContainer>
        {center && <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">{center}</div>}
      </div>
      <ul className="min-w-[10rem] flex-1 space-y-2 text-sm">
        {data.map((d) => (
          <li key={d.label} className="flex items-center justify-between gap-3">
            <span className="flex items-center gap-2 text-muted"><span className="h-2.5 w-2.5 rounded-[3px]" style={{ background: d.color }} />{d.label}</span>
            <span className="font-semibold tabular-nums">{num(d.value)} <span className="font-normal text-faint">{Math.round((d.value / total) * 100)}%</span></span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function Spark({ values, color = 'var(--c1)', width = 96, height = 28 }: { values: number[]; color?: string; width?: number; height?: number }) {
  if (values.length < 2) return <span className="text-faint">—</span>;
  const max = Math.max(...values);
  const min = Math.min(...values);
  const pts = values.map((v, i) => `${(i / (values.length - 1)) * (width - 4) + 2},${height - 3 - ((v - min) / (max - min || 1)) * (height - 6)}`).join(' ');
  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} aria-hidden>
      <polyline points={pts} fill="none" stroke={color} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  );
}

export function BarList({ items, fmt, color = 'var(--c1)', onPick }: { items: { id: string; label: ReactNode; value: number; sub?: ReactNode; color?: string }[]; fmt: (n: number) => string; color?: string; onPick?: (id: string) => void }) {
  const max = Math.max(1, ...items.map((i) => i.value));
  return (
    <ul className="space-y-3">
      {items.map((it) => (
        <li key={it.id}>
          <button type="button" disabled={!onPick} onClick={() => onPick?.(it.id)} className={cx('block w-full text-left', onPick && 'group')}>
            <div className="flex items-baseline justify-between gap-3 text-sm">
              <span className={cx('min-w-0 truncate font-semibold', onPick && 'group-hover:text-brand')}>{it.label}{it.sub && <span className="ml-2 font-normal text-muted">{it.sub}</span>}</span>
              <span className="shrink-0 tabular-nums text-muted">{fmt(it.value)}</span>
            </div>
            <div className="mt-1.5 h-1.5 rounded-full bg-surface-2">
              <div className="h-full rounded-full" style={{ width: it.value > 0 ? `${Math.max(2, (it.value / max) * 100)}%` : 0, background: it.color ?? color }} />
            </div>
          </button>
        </li>
      ))}
    </ul>
  );
}

// Schematic tile map of Sri Lanka's nine provinces (position ≈ geography).
const TILE: Record<string, [string, string]> = {
  northern: ['2', '1'], north_western: ['1', '2'], north_central: ['2', '2'], eastern: ['3', '2 / span 2'],
  western: ['1', '3 / span 2'], central: ['2', '3'], sabaragamuwa: ['2', '4'], uva: ['3', '4'], southern: ['2 / span 2', '5'],
};
export function ProvinceTiles({ values, fmt, active, onPick }: { values: Record<string, number>; fmt: (n: number) => string; active?: string; onPick?: (p: string) => void }) {
  const { t } = useI18n();
  const max = Math.max(1, ...Object.values(values));
  return (
    <div className="grid grid-cols-3 gap-1.5" style={{ gridTemplateRows: 'repeat(5, minmax(3.6rem, auto))' }}>
      {Object.entries(TILE).map(([p, [col, row]]) => {
        const v = values[p] ?? 0;
        const k = v / max;
        return (
          <button key={p} type="button" onClick={() => onPick?.(p)} title={`${t(`prov.${p}`)}: ${fmt(v)}`}
            className={cx('flex flex-col justify-between rounded-md px-2.5 py-2 text-left transition', active === p ? 'ring-2 ring-accent ring-offset-2 ring-offset-surface' : 'hover:brightness-95', k > 0.5 ? 'text-white' : 'text-ink')}
            style={{ gridColumn: col, gridRow: row, background: `rgb(var(--brand-solid) / ${0.1 + 0.82 * k})` }}>
            <span className="text-xs font-semibold leading-tight">{t(`prov.${p}`)}</span>
            <span className="text-[13px] font-bold tabular-nums">{fmt(v)}</span>
          </button>
        );
      })}
    </div>
  );
}
