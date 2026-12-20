import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Download, Printer } from 'lucide-react';
import { BarList, ChartCard, ProvinceTiles, TrendChart, useSectorSeries } from '@/components/charts';
import { SectorBadge } from '@/components/shared';
import { Button, DataTable, PageHeader, Panel, Seg, StatBand } from '@/components/ui';
import { useI18n } from '@/i18n';
import { useGov } from '@/lib/analytics';
import { downloadCsv } from '@/lib/csv';
import { isFiled } from '@/lib/tax';

type Scope = 'all' | 'digital' | 'hotel';

export default function Reports() {
  const { t, money, short, axis, pct, period, periodShort } = useI18n();
  const navigate = useNavigate();
  const [scope, setScope] = useState<Scope>('all');
  const [range, setRange] = useState<'3' | '6' | '12'>('12');
  const g = useGov(scope);
  const n = Number(range);
  const rows = g.byPeriod.slice(-n);
  const from = rows[0]?.period ?? '';
  const allSeries = useSectorSeries();
  const series = scope === 'all' ? allSeries : allSeries.filter((s) => s.key === scope);
  const components = [
    { key: 'VAT', label: t('tax.VAT'), color: 'var(--c1)' },
    { key: 'SSCL', label: t('tax.SSCL'), color: 'var(--c2)' },
    { key: 'TDL', label: t('tax.TDL'), color: 'var(--c3)' },
  ].filter((c) => scope !== 'digital' || c.key === 'VAT');

  const assessed = rows.reduce((s, r) => s + r.digital + r.hotel, 0);
  const gross = rows.reduce((s, r) => s + r.gross, 0);
  const collected = g.monthly.slice(-n).reduce((s, m) => s + m.digital + m.hotel, 0);

  const { byType, top } = useMemo(() => {
    const types = new Map<string, number>();
    const per = new Map<string, { gross: number; due: number; paid: number; count: number }>();
    for (const r of g.returns) {
      if (!isFiled(r) || r.period < from) continue;
      const tp = g.tpMap.get(r.taxpayerId)!;
      const key = `${tp.sector === 'hotel' ? 'htype' : 'dtype'}.${tp.subType}`;
      types.set(key, (types.get(key) ?? 0) + r.totalDue);
      const x = per.get(tp.id) ?? { gross: 0, due: 0, paid: 0, count: 0 };
      per.set(tp.id, { gross: x.gross + r.gross, due: x.due + r.totalDue, paid: x.paid + r.paid, count: x.count + 1 });
    }
    return {
      byType: [...types.entries()].sort((a, b) => b[1] - a[1]),
      top: [...per.entries()].map(([id, v]) => ({ tp: g.tpMap.get(id)!, ...v })).sort((a, b) => b.due - a.due).slice(0, 10),
    };
  }, [g.returns, g.tpMap, from]);

  const exportCsv = () =>
    downloadCsv(`tax-report-${range}m.csv`, [
      [t('c.period'), t('rep.gross'), t('sector.digital'), t('sector.hotel'), t('tax.VAT'), t('tax.SSCL'), t('tax.TDL')],
      ...rows.map((r) => [r.period, r.gross, r.digital, r.hotel, r.VAT, r.SSCL, r.TDL]),
    ]);

  return (
    <>
      <PageHeader title={t('nav.reports')} sub={t('rep.sub')}
        actions={
          <>
            <Seg value={scope} onChange={setScope} options={[{ value: 'all', label: t('c.allSectors') }, { value: 'digital', label: t('sector.digital') }, { value: 'hotel', label: t('sector.hotel') }]} />
            <Seg value={range} onChange={setRange} options={(['3', '6', '12'] as const).map((k) => ({ value: k, label: t('rep.months', { n: k }) }))} />
            <Button variant="secondary" icon={Download} onClick={exportCsv}>{t('c.exportCsv')}</Button>
            <Button variant="secondary" icon={Printer} onClick={() => window.print()}>{t('c.print')}</Button>
          </>
        } />
      <StatBand items={[
        { label: t('rep.gross'), value: short(gross), sub: t('rep.grossSub') },
        { label: t('rep.assessed'), value: short(assessed), sub: t('rep.effective', { pct: pct(gross ? assessed / gross : 0, 1) }) },
        { label: t('rep.collected'), value: short(collected), sub: t('rep.collectedSub') },
        { label: t('rep.rate'), value: pct(assessed ? Math.min(1, collected / assessed) : 0), sub: t('rep.rateSub') },
      ]} />

      <div className="mt-5 grid gap-5 xl:grid-cols-2">
        <ChartCard title={t('rep.chart.sector')} sub={t('rep.chart.sectorSub')} series={series}
          table={{ head: [t('c.period'), ...series.map((s) => s.label)], rows: rows.map((r) => [period(r.period), ...series.map((s) => money(r[s.key as 'digital' | 'hotel']))]) }}>
          <TrendChart kind="stack" data={rows.map((r) => ({ label: periodShort(r.period), digital: r.digital, hotel: r.hotel }))} series={series} fmt={short} axisFmt={axis} />
        </ChartCard>
        <ChartCard title={t('rep.chart.component')} sub={t('rep.chart.componentSub')} series={components}
          table={{ head: [t('c.period'), ...components.map((s) => s.label)], rows: rows.map((r) => [period(r.period), ...components.map((s) => money(r[s.key as 'VAT']))]) }}>
          <TrendChart kind="stack" data={rows.map((r) => ({ label: periodShort(r.period), VAT: r.VAT, SSCL: r.SSCL, TDL: r.TDL }))} series={components} fmt={short} axisFmt={axis} />
        </ChartCard>
      </div>

      <div className="mt-5 grid gap-5 xl:grid-cols-[1fr_1.4fr]">
        <div className="space-y-5">
          <Panel title={t('rep.byType')}><BarList fmt={short} items={byType.map(([k, v]) => ({ id: k, label: t(k), value: v, color: k.startsWith('htype') ? 'var(--c2)' : 'var(--c1)' }))} /></Panel>
          {scope !== 'digital' && <Panel title={t('gov.province.title')} sub={t('gov.province.sub')}><ProvinceTiles values={g.province} fmt={axis} /></Panel>}
        </div>
        <Panel title={t('rep.top')} sub={t('rep.topSub', { n })} flush>
          <DataTable rows={top} rowId={(r) => r.tp.id} pageSize={10} onRowClick={(r) => navigate(`/gov/taxpayers/${r.tp.id}`)}
            columns={[
              { id: 'tp', header: t('c.taxpayer'), cell: (r) => <span className="font-bold">{r.tp.name}</span> },
              { id: 'sector', header: t('c.sector'), cell: (r) => <SectorBadge sector={r.tp.sector} /> },
              { id: 'gross', header: t('rep.gross'), align: 'right', sort: (r) => r.gross, cell: (r) => short(r.gross) },
              { id: 'due', header: t('rep.assessed'), align: 'right', sort: (r) => r.due, cell: (r) => <b>{short(r.due)}</b> },
              { id: 'paid', header: t('calc.paid'), align: 'right', sort: (r) => r.paid, cell: (r) => short(r.paid) },
            ]} />
        </Panel>
      </div>
    </>
  );
}
