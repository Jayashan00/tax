import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowDownRight, ArrowUpRight, Banknote, FileCheck2, LifeBuoy, Radio, ShieldAlert, UserPlus } from 'lucide-react';
import { BarList, ChartCard, Donut, ProvinceTiles, TrendChart, useSectorSeries } from '@/components/charts';
import { LogLine } from '@/components/gov';
import { Button, PageHeader, Panel, Seg, StatBand, cx } from '@/components/ui';
import { useI18n } from '@/i18n';
import { useGov } from '@/lib/analytics';
import { dueDate } from '@/lib/tax';
import { useStore } from '@/store/store';

type Scope = 'all' | 'digital' | 'hotel';

export default function Dashboard() {
  const { t, short, axis, pct, period, periodShort, country, date, num } = useI18n();
  const navigate = useNavigate();
  const [scope, setScope] = useState<Scope>('all');
  const g = useGov(scope);
  const log = useStore((s) => s.log);
  const tickets = useStore((s) => s.tickets.filter((x) => x.status === 'open').length);
  const live = useStore((s) => s.live);
  const setLive = useStore((s) => s.setLive);
  const allSeries = useSectorSeries();
  const series = scope === 'all' ? allSeries : allSeries.filter((s) => s.key === scope);
  const cur = g.current;
  const delta = g.collectedPrev > 0 ? (g.collectedMonth - g.collectedPrev) / g.collectedPrev : 0;
  const trend = g.monthly.map((m) => ({ label: periodShort(m.period), digital: m.digital, hotel: m.hotel }));
  const top = [...g.profiles].sort((a, b) => b.paid - a.paid).slice(0, 6);
  const countries = Object.entries(g.country).sort((a, b) => b[1] - a[1]).slice(0, 6);
  const queue: [typeof FileCheck2, string, number, string][] = [
    [FileCheck2, 'gov.q.review', g.awaiting.length, '/gov/returns'],
    [UserPlus, 'gov.q.registrations', g.pendingReg.length, '/gov/taxpayers?tab=pending'],
    [Banknote, 'gov.q.transfers', g.pendingTransfers.length, '/gov/payments?tab=pending'],
    [ShieldAlert, 'gov.q.nonfilers', g.profiles.filter((p) => p.missed.length).length, '/gov/compliance'],
    [LifeBuoy, 'gov.q.tickets', tickets, '/gov/support'],
  ];

  return (
    <>
      <PageHeader title={t('gov.title')} sub={t('gov.sub', { period: period(cur.period), date: date(dueDate(cur.period, g.rules)) })}
        actions={
          <>
            <Seg value={scope} onChange={setScope} options={[{ value: 'all', label: t('c.allSectors') }, { value: 'digital', label: t('sector.digital') }, { value: 'hotel', label: t('sector.hotel') }]} />
            <Button variant={live ? 'accent' : 'secondary'} onClick={() => setLive(!live)} aria-pressed={live}>
              <Radio className={cx('h-4 w-4', live && 'animate-pulse2')} />{t(live ? 'gov.live.on' : 'gov.live.off')}
            </Button>
          </>
        } />

      <StatBand cols={5} items={[
        { label: t('gov.kpi.month'), value: short(g.collectedMonth), sub: <span className={cx('inline-flex items-center gap-1 font-semibold', delta >= 0 ? 'text-good-ink' : 'text-critical-ink')}>{delta >= 0 ? <ArrowUpRight className="h-4 w-4" /> : <ArrowDownRight className="h-4 w-4" />}{t('gov.kpi.vsLast', { pct: pct(Math.abs(delta)) })}</span> },
        { label: t('gov.kpi.collected12'), value: short(g.collected12), sub: t('gov.kpi.today', { amount: short(g.collectedToday) }) },
        { label: t('gov.kpi.outstanding'), value: short(g.outstanding), sub: t('tpd.kpi.ofWhichOverdue', { amount: short(g.overdue) }), tone: g.overdue > 0 ? 'critical' : undefined },
        { label: t('gov.kpi.compliance'), value: pct(cur.rate), sub: t('gov.kpi.filedOf', { filed: cur.onTime + cur.late, expected: cur.expected }) },
        { label: t('gov.kpi.active'), value: num(g.active.length), sub: t('gov.kpi.pendingReg', { n: g.pendingReg.length }) },
      ]} />

      <div className="mt-5 grid gap-5 xl:grid-cols-[1.7fr_1fr]">
        <ChartCard title={t('gov.chart.collections')} sub={t('gov.chart.collectionsSub')} series={series}
          table={{ head: [t('c.month'), ...series.map((s) => s.label)], rows: g.monthly.map((m) => [period(m.period), ...series.map((s) => short(m[s.key as 'digital' | 'hotel']))]) }}>
          <TrendChart kind="stack" data={trend} series={series} fmt={short} axisFmt={axis} height={280} />
        </ChartCard>
        <Panel title={t('gov.filing.title', { period: period(cur.period) })} sub={t('gov.filing.sub', { date: date(dueDate(cur.period, g.rules)) })}>
          <Donut center={<><span className="display text-3xl font-extrabold tabular-nums">{pct(cur.rate)}</span><span className="text-xs text-muted">{t('gov.filing.filed')}</span></>}
            data={[
              { label: t('fst.onTime'), value: cur.onTime, color: 'rgb(var(--good))' },
              { label: t('fst.late'), value: cur.late, color: 'rgb(var(--warn))' },
              { label: t('fst.pending'), value: cur.pending, color: 'rgb(var(--line-strong))' },
              { label: t('fst.missing'), value: cur.missing, color: 'rgb(var(--critical))' },
            ]} />
          <Link to="/gov/compliance" className="link mt-5 inline-block text-sm">{t('gov.filing.open')}</Link>
        </Panel>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-2 xl:grid-cols-3">
        {scope !== 'digital' && (
          <Panel title={t('gov.province.title')} sub={t('gov.province.sub')}>
            <ProvinceTiles values={g.province} fmt={axis} onPick={(p) => navigate(`/gov/taxpayers?province=${p}`)} />
          </Panel>
        )}
        {scope !== 'hotel' && (
          <Panel title={t('gov.country.title')} sub={t('gov.country.sub')}>
            <BarList fmt={short} items={countries.map(([c, v]) => ({ id: c, label: country(c), value: v }))} />
          </Panel>
        )}
        <Panel title={t('gov.queue.title')} flush className={scope === 'all' ? '' : 'xl:col-span-2'}>
          <ul className="divide-y divide-line">
            {queue.map(([I, k, n, to]) => (
              <li key={k}>
                <Link to={to} className="flex items-center gap-3 px-5 py-3.5 transition hover:bg-surface-2/70">
                  <I className="h-5 w-5 shrink-0 text-brand" />
                  <span className="flex-1 text-sm font-semibold">{t(k)}</span>
                  <span className={cx('min-w-8 rounded-full px-2 py-0.5 text-center text-sm font-bold tabular-nums', n > 0 ? 'bg-accent-soft text-accent-ink' : 'bg-surface-2 text-muted')}>{n}</span>
                </Link>
              </li>
            ))}
          </ul>
        </Panel>
      </div>

      <div className="mt-5 grid gap-5 xl:grid-cols-2">
        <Panel title={<span className="flex items-center gap-2">{t('gov.feed.title')}{live && <span className="h-2 w-2 animate-pulse2 rounded-full bg-accent" />}</span>} sub={t('gov.feed.sub')}
          actions={<Link to="/gov/log" className="link text-sm">{t('c.viewAll')}</Link>}>
          <div className="space-y-3.5">{log.slice(0, 9).map((e) => <LogLine key={e.id} e={e} />)}</div>
        </Panel>
        <Panel title={t('gov.top.title')} sub={t('gov.top.sub')}>
          <BarList fmt={short} onPick={(id) => navigate(`/gov/taxpayers/${id}`)}
            items={top.map((p) => ({ id: p.tp.id, label: p.tp.name, sub: t(`sector.${p.tp.sector}`), value: p.paid, color: p.tp.sector === 'digital' ? 'var(--c1)' : 'var(--c2)' }))} />
        </Panel>
      </div>
    </>
  );
}
