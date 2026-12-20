import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { BellRing, CheckCircle2, ScanSearch, ShieldCheck } from 'lucide-react';
import { BarList, ChartCard, Spark, TrendChart } from '@/components/charts';
import { AuditModal, NoticeModal, RiskMeter } from '@/components/gov';
import { SectorBadge } from '@/components/shared';
import { Badge, Button, DataTable, EmptyState, PageHeader, Panel, Seg, StatBand, Tabs } from '@/components/ui';
import { useI18n } from '@/i18n';
import { useGov } from '@/lib/analytics';
import { toast, useStore } from '@/store/store';

type Scope = 'all' | 'digital' | 'hotel';
type Tab = 'nonfilers' | 'overdue' | 'risk';

export default function Compliance() {
  const { t, short, pct, period, periodShort, num } = useI18n();
  const [scope, setScope] = useState<Scope>('all');
  const g = useGov(scope);
  const send = useStore((s) => s.sendNotice);
  const [tab, setTab] = useState<Tab>('nonfilers');
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [noticeTo, setNoticeTo] = useState<string[] | null>(null);
  const [auditFor, setAuditFor] = useState<string | null>(null);

  const nonFilers = useMemo(() => g.profiles.filter((p) => p.missed.length > 0 && p.tp.status === 'active'), [g.profiles]);
  const debtors = useMemo(() => g.profiles.filter((p) => p.overdue > 0).sort((a, b) => b.overdue - a.overdue), [g.profiles]);
  const risky = useMemo(() => [...g.profiles].sort((a, b) => b.risk.score - a.risk.score), [g.profiles]);
  const status = [
    { key: 'onTime', label: t('fst.onTime'), color: 'rgb(var(--good))' },
    { key: 'late', label: t('fst.late'), color: 'rgb(var(--warn))' },
    { key: 'pending', label: t('fst.pending'), color: 'rgb(var(--line-strong))' },
    { key: 'missing', label: t('fst.missing'), color: 'rgb(var(--critical))' },
  ];
  const cur = g.current;
  const remind = (ids: string[]) => {
    // each taxpayer is reminded about their own missed periods
    ids.forEach((id) => {
      const p = nonFilers.find((x) => x.tp.id === id);
      if (p) send({ taxpayerIds: [id], type: 'reminder', templ: 'missed', params: { period: p.missed[p.missed.length - 1] } });
    });
    toast(t('comp.reminded', { n: ids.length }));
    setPicked(new Set());
  };

  return (
    <>
      <PageHeader title={t('nav.compliance')} sub={t('comp.sub')}
        actions={<Seg value={scope} onChange={(v) => { setScope(v); setPicked(new Set()); }} options={[{ value: 'all', label: t('c.allSectors') }, { value: 'digital', label: t('sector.digital') }, { value: 'hotel', label: t('sector.hotel') }]} />} />

      <StatBand items={[
        { label: t('comp.kpi.rate', { period: periodShort(cur.period) }), value: pct(cur.rate), sub: t('gov.kpi.filedOf', { filed: cur.onTime + cur.late, expected: cur.expected }), icon: ShieldCheck },
        { label: t('comp.kpi.nonfilers'), value: num(nonFilers.length), sub: t('comp.kpi.nonfilersSub'), tone: nonFilers.length ? 'critical' : undefined },
        { label: t('comp.kpi.overdue'), value: short(g.overdue), sub: t('comp.kpi.overdueSub', { n: debtors.length }) },
        { label: t('comp.kpi.highRisk'), value: num(g.profiles.filter((p) => p.risk.level === 'high').length), sub: t('comp.kpi.highRiskSub') },
      ]} />

      <div className="mt-5 grid gap-5 xl:grid-cols-[1.6fr_1fr]">
        <ChartCard title={t('comp.chart.title')} sub={t('comp.chart.sub')} series={status}
          table={{ head: [t('c.period'), ...status.map((s) => s.label)], rows: g.filing.map((f) => [period(f.period), f.onTime, f.late, f.pending, f.missing]) }}>
          <TrendChart kind="stack" height={250} series={status} fmt={(n) => num(n)} data={g.filing.map((f) => ({ label: periodShort(f.period), onTime: f.onTime, late: f.late, pending: f.pending, missing: f.missing }))} />
        </ChartCard>
        <Panel title={t('comp.ageing.title')} sub={t('comp.ageing.sub')}>
          <BarList fmt={short} color="rgb(var(--critical))" items={['0', '1', '2', '3'].map((k, i) => ({ id: k, label: t(`comp.age.${k}`), value: g.ageing[i] }))} />
        </Panel>
      </div>

      <Panel flush className="mt-5">
        <div className="px-5 pt-2">
          <Tabs value={tab} onChange={(v) => { setTab(v); setPicked(new Set()); }} tabs={[{ id: 'nonfilers', label: t('comp.tab.nonfilers'), count: nonFilers.length }, { id: 'overdue', label: t('comp.tab.overdue'), count: debtors.length }, { id: 'risk', label: t('comp.tab.risk') }]} />
        </div>

        {tab === 'nonfilers' && (
          <>
            {picked.size > 0 && <div className="flex justify-end border-b border-line px-5 py-3"><Button size="sm" icon={BellRing} onClick={() => remind([...picked])}>{t('comp.remind', { n: picked.size })}</Button></div>}
            <DataTable rows={nonFilers} rowId={(p) => p.tp.id} selected={picked} onSelect={setPicked} pageSize={10}
              empty={<EmptyState icon={CheckCircle2} title={t('comp.nonfilers.empty')} />}
              columns={[
                { id: 'tp', header: t('c.taxpayer'), sort: (p) => p.tp.name, cell: (p) => <Link to={`/gov/taxpayers/${p.tp.id}`} className="font-bold hover:text-brand">{p.tp.name}</Link> },
                { id: 'sector', header: t('c.sector'), cell: (p) => <SectorBadge sector={p.tp.sector} /> },
                { id: 'missed', header: t('comp.col.missed'), sort: (p) => p.missed.length, cell: (p) => <span className="flex flex-wrap gap-1">{p.missed.map((m) => <Badge key={m} tone="critical">{periodShort(m)}</Badge>)}</span> },
                { id: 'risk', header: t('tps.risk'), sort: (p) => p.risk.score, cell: (p) => <RiskMeter score={p.risk.score} level={p.risk.level} /> },
                { id: 'act', header: '', align: 'right', cell: (p) => <Button size="sm" variant="subtle" onClick={() => remind([p.tp.id])}>{t('comp.remindOne')}</Button> },
              ]} />
          </>
        )}

        {tab === 'overdue' && (
          <DataTable rows={debtors} rowId={(p) => p.tp.id} pageSize={10} empty={<EmptyState icon={CheckCircle2} title={t('comp.overdue.empty')} />}
            columns={[
              { id: 'tp', header: t('c.taxpayer'), sort: (p) => p.tp.name, cell: (p) => <Link to={`/gov/taxpayers/${p.tp.id}`} className="font-bold hover:text-brand">{p.tp.name}</Link> },
              { id: 'sector', header: t('c.sector'), cell: (p) => <SectorBadge sector={p.tp.sector} /> },
              { id: 'overdue', header: t('st.overdue'), align: 'right', sort: (p) => p.overdue, cell: (p) => <b className="text-critical-ink">{short(p.overdue)}</b> },
              { id: 'out', header: t('tpd.kpi.outstanding'), align: 'right', sort: (p) => p.outstanding, cell: (p) => short(p.outstanding) },
              { id: 'risk', header: t('tps.risk'), sort: (p) => p.risk.score, cell: (p) => <RiskMeter score={p.risk.score} level={p.risk.level} /> },
              { id: 'act', header: '', align: 'right', cell: (p) => <Button size="sm" variant="subtle" onClick={() => setNoticeTo([p.tp.id])}>{t('comp.penaltyNotice')}</Button> },
            ]} />
        )}

        {tab === 'risk' && (
          <DataTable rows={risky} rowId={(p) => p.tp.id} pageSize={10} initialSort={{ id: 'risk', dir: 'desc' }}
            columns={[
              { id: 'tp', header: t('c.taxpayer'), sort: (p) => p.tp.name, cell: (p) => <Link to={`/gov/taxpayers/${p.tp.id}`} className="font-bold hover:text-brand">{p.tp.name}</Link> },
              { id: 'sector', header: t('c.sector'), cell: (p) => <SectorBadge sector={p.tp.sector} /> },
              { id: 'risk', header: t('tps.risk'), sort: (p) => p.risk.score, cell: (p) => <RiskMeter score={p.risk.score} level={p.risk.level} /> },
              { id: 'flags', header: t('comp.col.flags'), cell: (p) => (p.risk.flags.length ? <span className="flex max-w-md flex-wrap gap-1">{p.risk.flags.map((f) => <Badge key={f} tone={f === 'non_filer' || f === 'revenue_drop' ? 'critical' : 'warn'}>{t(`flag.${f}.short`)}</Badge>)}</span> : <span className="text-muted">—</span>) },
              { id: 'trend', header: t('comp.col.trend'), cell: (p) => <Spark values={p.trend} color={p.tp.sector === 'digital' ? 'var(--c1)' : 'var(--c2)'} /> },
              { id: 'act', header: '', align: 'right', cell: (p) => <Button size="sm" variant="ghost" icon={ScanSearch} onClick={() => setAuditFor(p.tp.id)}>{t('aud.open')}</Button> },
            ]} />
        )}
      </Panel>
      {noticeTo && <NoticeModal taxpayerIds={noticeTo} onClose={() => setNoticeTo(null)} />}
      {auditFor && <AuditModal taxpayerId={auditFor} onClose={() => setAuditFor(null)} />}
    </>
  );
}
