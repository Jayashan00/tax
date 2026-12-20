import { Link, useNavigate } from 'react-router-dom';
import { AlertTriangle, BellRing, CalendarClock, CheckCircle2, FilePlus2, Wallet } from 'lucide-react';
import { ChartCard, TrendChart } from '@/components/charts';
import { Button, Callout, DataTable, PageHeader, Panel, StatBand, StatusBadge, cx, statusTone } from '@/components/ui';
import { useI18n } from '@/i18n';
import { noticeText, payStatusOf, useTaxpayerData } from '@/lib/hooks';
import { balance, isFiled, isOverdue, needsAction } from '@/lib/tax';
import type { Obligation } from '@/lib/tax';
import { useStore } from '@/store/store';

const CELL: Record<string, string> = { neutral: 'bg-surface-2 text-muted', brand: 'bg-brand-soft text-brand-ink', good: 'bg-good-soft text-good-ink', warn: 'bg-warn-soft text-warn-ink', critical: 'bg-critical-soft text-critical-ink', accent: 'bg-accent-soft text-accent-ink', serious: 'bg-serious-soft text-serious-ink' };

export default function Dashboard() {
  const i18n = useI18n();
  const { t, money, short, axis, period, periodShort, date, pct, ago, note } = i18n;
  const navigate = useNavigate();
  const id = useStore((s) => s.session?.id);
  const d = useTaxpayerData(id);
  const tp = d.tp!;
  const ob = d.currentOb;
  const state = ob?.state ?? 'settled';
  const toFix = d.returns.filter(needsAction);
  const unread = d.notices.filter((n) => !n.read);
  const color = tp.sector === 'digital' ? 'var(--c1)' : 'var(--c2)';
  const chart = [...d.returns].filter(isFiled).reverse().slice(-12).map((r) => ({ label: periodShort(r.period), tax: r.totalDue }));
  const open = (o: Obligation) => navigate(o.ret && o.state !== 'draft' ? `/app/returns/${o.ret.id}` : o.ret ? `/app/file/${o.ret.id}` : `/app/file?period=${o.period}`);

  const headline: Record<string, { tone: string; title: string; action?: [string, string] }> = {
    due: { tone: 'accent', title: t('tpd.next.due', { period: period(d.current), date: date(d.due) }), action: [t('tpd.fileNow'), `/app/file?period=${d.current}`] },
    draft: { tone: 'accent', title: t('tpd.next.draft', { period: period(d.current), date: date(d.due) }), action: [t('tpd.continueDraft'), `/app/file/${ob?.ret?.id}`] },
    missed: { tone: 'critical', title: t('tpd.next.missed', { period: period(d.current), date: date(d.due) }), action: [t('tpd.fileNow'), `/app/file?period=${d.current}`] },
    filed: { tone: 'brand', title: ob?.ret && balance(ob.ret) > 0 ? t('tpd.next.filedUnpaid', { period: period(d.current), amount: money(balance(ob.ret)) }) : t('tpd.next.filed', { period: period(d.current) }), action: ob?.ret && balance(ob.ret) > 0 ? [t('c.payNow'), `/app/payments?pay=${ob.ret.id}`] : undefined },
    overdue: { tone: 'critical', title: t('tpd.next.overdue', { period: period(d.current), amount: money(ob?.ret ? balance(ob.ret) : 0) }), action: [t('c.payNow'), `/app/payments?pay=${ob?.ret?.id}`] },
    action: { tone: 'warn', title: t('tpd.next.action', { period: period(d.current) }), action: [t('ret.amend'), `/app/file/${ob?.ret?.id}`] },
    settled: { tone: 'good', title: t('tpd.next.settled', { period: period(d.current) }) },
  };
  const h = headline[state];
  const showCountdown = state === 'due' || state === 'draft';

  return (
    <>
      <PageHeader title={t('tpd.hello', { name: tp.contactName.split(' ')[0] })} sub={`${tp.name} — ${t('c.tin')} ${tp.tin}`}
        actions={<Link to="/app/file"><Button icon={FilePlus2}>{t('nav.file')}</Button></Link>} />

      <section className={cx('mb-5 flex flex-wrap items-center gap-5 rounded-lg px-5 py-5 sm:px-6', CELL[h.tone])}>
        {showCountdown ? (
          <div className="text-center">
            <p className="display text-5xl font-extrabold leading-none tabular-nums">{Math.max(0, d.daysLeft)}</p>
            <p className="mt-1 text-[13px] font-semibold">{t(d.daysLeft === 1 ? 'tpd.dayLeft' : 'tpd.daysLeft')}</p>
          </div>
        ) : state === 'settled' || state === 'filed' ? <CheckCircle2 className="h-10 w-10 shrink-0" /> : <AlertTriangle className="h-10 w-10 shrink-0" />}
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-2 text-[13px] font-semibold"><CalendarClock className="h-4 w-4" />{t('tpd.next.label')}</p>
          <p className="mt-1 text-lg font-bold leading-snug text-ink">{h.title}</p>
        </div>
        {h.action && <Link to={h.action[1]}><Button size="lg" variant={state === 'missed' || state === 'overdue' ? 'danger' : 'primary'}>{h.action[0]}</Button></Link>}
      </section>

      {toFix.filter((r) => r.period !== d.current).map((r) => (
        <Callout key={r.id} tone="warn" icon={AlertTriangle} className="mb-3" title={t('tpd.fix.title', { period: period(r.period) })}
          action={<Link to={`/app/file/${r.id}`}><Button size="sm" variant="secondary">{t('ret.amend')}</Button></Link>}>
          {note(r.reviewNote)}
        </Callout>
      ))}
      {d.overdue > 0 && state !== 'overdue' && (
        <Callout tone="critical" icon={AlertTriangle} className="mb-3" title={t('tpd.overdue.title', { amount: money(d.overdue) })}
          action={<Link to="/app/payments"><Button size="sm" variant="danger">{t('c.payNow')}</Button></Link>}>
          {t('tpd.overdue.text', { pct: d.rules.interestMonthlyPct })}
        </Callout>
      )}

      <div className="mt-5">
        <StatBand items={[
          { label: t('tpd.kpi.outstanding'), value: short(d.outstanding), sub: d.overdue > 0 ? t('tpd.kpi.ofWhichOverdue', { amount: short(d.overdue) }) : t('tpd.kpi.noneOverdue'), icon: Wallet, tone: d.overdue > 0 ? 'critical' : undefined },
          { label: t('tpd.kpi.paid'), value: short(d.paidTotal), sub: d.pendingPay > 0 ? t('tpd.kpi.pendingConfirm', { amount: short(d.pendingPay) }) : t('tpd.kpi.last12') },
          { label: t('tpd.kpi.onTime'), value: pct(d.onTimeRate), sub: t('tpd.kpi.onTimeSub', { n: d.obs.length }) },
          { label: t('tpd.kpi.notices'), value: unread.length, sub: <Link to="/app/notices" className="link">{t('tpd.kpi.openInbox')}</Link>, icon: BellRing },
        ]} />
      </div>

      <div className="mt-5 grid gap-5 xl:grid-cols-[1.5fr_1fr]">
        <ChartCard title={t('tpd.chart.title')} sub={t('tpd.chart.sub')} table={{ head: [t('c.period'), t('c.taxDue')], rows: chart.map((c) => [c.label, money(c.tax)]) }}>
          <TrendChart kind="bar" data={chart} series={[{ key: 'tax', label: t('c.taxDue'), color }]} fmt={short} axisFmt={axis} height={250} />
        </ChartCard>

        <Panel title={t('tpd.cal.title')} sub={t('tpd.cal.sub')}>
          <div className="grid grid-cols-4 gap-1.5">
            {d.obs.map((o) => (
              <button key={o.period} type="button" onClick={() => open(o)} title={`${period(o.period)} — ${t(`st.${o.state}`)}`}
                className={cx('rounded-md px-2 py-2.5 text-left transition hover:brightness-95', CELL[statusTone(o.state)])}>
                <span className="block text-[13px] font-bold">{periodShort(o.period)}</span>
                <span className="block text-xs">{t(`st.${o.state}`)}</span>
              </button>
            ))}
          </div>
          {d.obs.length === 0 && <p className="text-sm text-muted">{t('tpd.cal.empty')}</p>}
        </Panel>
      </div>

      <div className="mt-5 grid gap-5 xl:grid-cols-[1.5fr_1fr]">
        <Panel title={t('tpd.recent.title')} actions={<Link to="/app/returns" className="link text-sm">{t('c.viewAll')}</Link>} flush>
          <DataTable rows={d.returns.slice(0, 5)} rowId={(r) => r.id} onRowClick={(r) => navigate(r.status === 'draft' ? `/app/file/${r.id}` : `/app/returns/${r.id}`)} pageSize={5}
            columns={[
              { id: 'period', header: t('c.period'), cell: (r) => <span className="font-semibold">{period(r.period)}</span> },
              { id: 'due', header: t('c.taxDue'), align: 'right', cell: (r) => money(r.totalDue) },
              { id: 'status', header: t('c.status'), cell: (r) => <StatusBadge status={r.status} /> },
              { id: 'pay', header: t('c.payment'), cell: (r) => (isFiled(r) ? <StatusBadge status={payStatusOf(r, isOverdue(r, d.rules))} /> : '—') },
            ]} />
        </Panel>
        <Panel title={t('nav.notices')} actions={<Link to="/app/notices" className="link text-sm">{t('c.viewAll')}</Link>} flush>
          <ul className="divide-y divide-line">
            {d.notices.slice(0, 4).map((n) => (
              <li key={n.id}>
                <Link to="/app/notices" className="flex gap-3 px-5 py-3 transition hover:bg-surface-2/70">
                  <span className={cx('mt-1.5 h-2 w-2 shrink-0 rounded-full', n.read ? 'bg-line-strong' : 'bg-accent')} />
                  <span className="min-w-0">
                    <span className={cx('block truncate text-sm', !n.read && 'font-bold')}>{noticeText(n, i18n).subject}</span>
                    <span className="text-xs text-muted">{ago(n.at)}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </Panel>
      </div>
    </>
  );
}
