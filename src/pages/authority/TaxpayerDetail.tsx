import { useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { AlertTriangle, ArrowLeft, Ban, FileText, Megaphone, RotateCcw, ScanSearch } from 'lucide-react';
import { ChartCard, TrendChart } from '@/components/charts';
import { AuditModal, NoticeModal, ReturnDrawer, RiskMeter } from '@/components/gov';
import { SectorBadge } from '@/components/shared';
import { Avatar, Badge, Button, Callout, DataTable, EmptyState, KeyVal, PageHeader, Panel, StatBand, StatusBadge, Tabs, cx, statusTone } from '@/components/ui';
import { useI18n } from '@/i18n';
import { fileSize } from '@/lib/csv';
import { noticeText, payStatusOf, useTaxpayerData } from '@/lib/hooks';
import { dueDate, filedLate, isFiled, isOverdue } from '@/lib/tax';
import { toast, useStore } from '@/store/store';

type Tab = 'overview' | 'returns' | 'payments' | 'records';
const CELL: Record<string, string> = { neutral: 'bg-surface-2 text-muted', brand: 'bg-brand-soft text-brand-ink', good: 'bg-good-soft text-good-ink', warn: 'bg-warn-soft text-warn-ink', critical: 'bg-critical-soft text-critical-ink', accent: 'bg-accent-soft text-accent-ink', serious: 'bg-serious-soft text-serious-ink' };

export default function TaxpayerDetail() {
  const i18n = useI18n();
  const { t, money, short, axis, pct, period, periodShort, date, dateTime, country } = i18n;
  const { id } = useParams();
  const d = useTaxpayerData(id);
  const docs = useStore((s) => s.docs);
  const audits = useStore((s) => s.audits);
  const setStatus = useStore((s) => s.setTaxpayerStatus);
  const verify = useStore((s) => s.verifyDoc);
  const [tab, setTab] = useState<Tab>('overview');
  const [openRet, setOpenRet] = useState<string | null>(null);
  const [notice, setNotice] = useState(false);
  const [audit, setAudit] = useState(false);
  const tp = d.tp;
  if (!tp) return <Navigate to="/gov/taxpayers" replace />;
  const hotel = tp.sector === 'hotel';
  const myDocs = docs.filter((x) => x.taxpayerId === tp.id);
  const myAudits = audits.filter((a) => a.taxpayerId === tp.id);
  const chart = [...d.returns].filter(isFiled).reverse().map((r) => ({ label: periodShort(r.period), tax: r.totalDue, gross: r.gross }));
  const ret = d.returns.find((r) => r.id === openRet);

  return (
    <>
      <PageHeader
        back={<Link to="/gov/taxpayers" className="mb-2 inline-flex items-center gap-1.5 text-sm font-semibold text-muted hover:text-ink"><ArrowLeft className="h-4 w-4" />{t('nav.taxpayers')}</Link>}
        title={<span className="flex flex-wrap items-center gap-3"><Avatar name={tp.name} className="h-10 w-10" />{tp.name}</span>}
        sub={<span className="flex flex-wrap items-center gap-2.5 pt-1"><SectorBadge sector={tp.sector} /><StatusBadge status={tp.status} /><span className="tabular-nums">{t('c.tin')} {tp.tin}</span></span>}
        actions={
          <>
            <Button variant="secondary" icon={Megaphone} onClick={() => setNotice(true)}>{t('ncomp.title')}</Button>
            <Button variant="secondary" icon={ScanSearch} onClick={() => setAudit(true)}>{t('aud.open')}</Button>
            {tp.status === 'active' && <Button variant="ghost" icon={Ban} onClick={() => { setStatus(tp.id, 'suspended'); toast(t('tp.suspended'), 'info'); }}>{t('tp.suspend')}</Button>}
            {tp.status === 'suspended' && <Button variant="ghost" icon={RotateCcw} onClick={() => { setStatus(tp.id, 'active'); toast(t('tp.reactivated')); }}>{t('tp.reactivate')}</Button>}
          </>
        } />

      <StatBand items={[
        { label: t('tps.paid12'), value: short(d.paidTotal) },
        { label: t('tpd.kpi.outstanding'), value: short(d.outstanding), sub: d.overdue > 0 ? t('tpd.kpi.ofWhichOverdue', { amount: short(d.overdue) }) : t('tpd.kpi.noneOverdue'), tone: d.overdue > 0 ? 'critical' : undefined },
        { label: t('tpd.kpi.onTime'), value: pct(d.onTimeRate), sub: t('tpd.kpi.onTimeSub', { n: d.obs.length }) },
        { label: t('tps.risk'), value: <span className="flex items-center gap-3">{d.risk.score}<Badge tone={statusTone(d.risk.level)}>{t(`risk.${d.risk.level}`)}</Badge></span>, sub: <RiskMeter score={d.risk.score} level={d.risk.level} /> },
      ]} />

      {d.risk.flags.length > 0 && (
        <Callout tone={d.risk.level === 'high' ? 'critical' : 'warn'} icon={AlertTriangle} className="mt-5" title={t('tp.flags')}>
          <ul className="mt-1 list-disc space-y-0.5 pl-5">{d.risk.flags.map((f) => <li key={f}>{t(`flag.${f}`)}</li>)}</ul>
        </Callout>
      )}

      <div className="mt-5"><Tabs value={tab} onChange={setTab} tabs={[{ id: 'overview', label: t('tp.tab.overview') }, { id: 'returns', label: t('nav.returns'), count: d.returns.length }, { id: 'payments', label: t('nav.payments'), count: d.payments.length }, { id: 'records', label: t('tp.tab.records') }]} /></div>

      {tab === 'overview' && (
        <div className="mt-5 grid gap-5 xl:grid-cols-[1.4fr_1fr]">
          <div className="space-y-5">
            <ChartCard title={t('tpd.chart.title')} table={{ head: [t('c.period'), t('rep.gross'), t('c.taxDue')], rows: chart.map((c) => [c.label, money(c.gross), money(c.tax)]) }}>
              {chart.length ? <TrendChart kind="bar" data={chart} series={[{ key: 'tax', label: t('c.taxDue'), color: hotel ? 'var(--c2)' : 'var(--c1)' }]} fmt={short} axisFmt={axis} height={230} /> : <EmptyState title={t('rets.empty')} />}
            </ChartCard>
            <Panel title={t('tpd.cal.title')}>
              <div className="grid grid-cols-4 gap-1.5 sm:grid-cols-6">
                {d.obs.map((o) => (
                  <button key={o.period} type="button" disabled={!o.ret} onClick={() => o.ret && setOpenRet(o.ret.id)} className={cx('rounded-md px-2 py-2 text-left', CELL[statusTone(o.state)])}>
                    <span className="block text-[13px] font-bold">{periodShort(o.period)}</span><span className="block text-xs">{t(`st.${o.state}`)}</span>
                  </button>
                ))}
              </div>
            </Panel>
          </div>
          <div className="space-y-5">
            <Panel title={t('set.profile')}>
              <KeyVal items={[
                [t('c.type'), t(`${hotel ? 'htype' : 'dtype'}.${tp.subType}`)], [t('reg.country'), country(tp.country)],
                [t('reg.contactName'), tp.contactName], [t('c.phone'), tp.phone], [t('c.email'), tp.email], [t('c.address'), tp.address],
                [t('set.registered'), date(tp.registeredOn)], [t(hotel ? 'nav.properties' : 'nav.platforms'), d.assets.length],
              ]} />
            </Panel>
            {myAudits.length > 0 && (
              <Panel title={t('nav.audits')} flush>
                <ul className="divide-y divide-line">{myAudits.map((a) => (
                  <li key={a.id} className="px-5 py-3 text-sm"><span className="flex items-center justify-between gap-2"><b className="tabular-nums">{a.ref}</b><Badge tone={a.stage === 'closed' ? 'neutral' : 'serious'}>{t(`astage.${a.stage}`)}</Badge></span><span className="mt-1 block text-muted">{a.reason}</span></li>
                ))}</ul>
              </Panel>
            )}
            <Panel title={t('tp.notices')} flush>
              {d.notices.length === 0 ? <EmptyState title={t('ntc.empty')} /> : (
                <ul className="divide-y divide-line">{d.notices.slice(0, 5).map((n) => (
                  <li key={n.id} className="px-5 py-3 text-sm"><span className="block font-semibold">{noticeText(n, i18n).subject}</span><span className="text-xs text-muted">{dateTime(n.at)} — {t(n.read ? 'ntc.read' : 'ntc.unread')}</span></li>
                ))}</ul>
              )}
            </Panel>
          </div>
        </div>
      )}

      {tab === 'returns' && (
        <Panel className="mt-5" flush>
          <DataTable rows={d.returns.filter(isFiled)} rowId={(r) => r.id} onRowClick={(r) => setOpenRet(r.id)} initialSort={{ id: 'period', dir: 'desc' }} empty={<EmptyState icon={FileText} title={t('rets.empty')} />}
            columns={[
              { id: 'ref', header: t('c.reference'), cell: (r) => <span className="font-semibold tabular-nums">{r.ref}</span> },
              { id: 'period', header: t('c.period'), sort: (r) => r.period, cell: (r) => period(r.period) },
              { id: 'filed', header: t('ret.filedOn'), cell: (r) => <>{date(r.submittedAt!)} {filedLate(r, d.rules) && <Badge tone="serious">{t('st.late')}</Badge>}</> },
              { id: 'gross', header: t('rep.gross'), align: 'right', sort: (r) => r.gross, cell: (r) => money(r.gross) },
              { id: 'due', header: t('c.taxDue'), align: 'right', sort: (r) => r.totalDue, cell: (r) => <b>{money(r.totalDue)}</b> },
              { id: 'status', header: t('c.status'), cell: (r) => <StatusBadge status={r.status} /> },
              { id: 'pay', header: t('c.payment'), cell: (r) => <StatusBadge status={payStatusOf(r, isOverdue(r, d.rules))} /> },
            ]} />
        </Panel>
      )}

      {tab === 'payments' && (
        <Panel className="mt-5" flush>
          <DataTable rows={d.payments} rowId={(p) => p.id} initialSort={{ id: 'at', dir: 'desc' }} empty={<EmptyState title={t('pay.history.empty')} />}
            columns={[
              { id: 'no', header: t('rcp.no'), cell: (p) => <span className="font-semibold tabular-nums">{p.receiptNo}</span> },
              { id: 'at', header: t('c.date'), sort: (p) => p.at, cell: (p) => dateTime(p.at) },
              { id: 'period', header: t('c.period'), cell: (p) => { const r = d.returns.find((x) => x.id === p.returnId); return r ? <>{period(r.period)} <span className="text-muted">({date(dueDate(r.period, d.rules))})</span></> : '—'; } },
              { id: 'method', header: t('pay.method'), cell: (p) => t(`method.${p.method}`) },
              { id: 'amount', header: t('c.amount'), align: 'right', sort: (p) => p.amount, cell: (p) => <b>{money(p.amount, 2)}</b> },
              { id: 'status', header: t('c.status'), cell: (p) => <StatusBadge status={p.status} /> },
              { id: 'rec', header: t('gpay.reconciled'), cell: (p) => (p.status === 'success' ? <StatusBadge status={p.reconciled ? 'reconciled' : 'unreconciled'} /> : '—') },
            ]} />
        </Panel>
      )}

      {tab === 'records' && (
        <div className="mt-5 grid gap-5 xl:grid-cols-2">
          <Panel title={t(hotel ? 'nav.properties' : 'nav.platforms')} flush>
            <ul className="divide-y divide-line">{d.assets.map((a) => (
              <li key={a.id} className="flex items-center justify-between gap-3 px-5 py-3 text-sm">
                <span><b className="block">{a.name}</b><span className="text-muted">{t(`${hotel ? 'htype' : 'dtype'}.${a.category}`)}{a.district && ` — ${t(`dist.${a.district}`)}`}{a.rooms ? `, ${t('file.rooms', { n: a.rooms })}` : ''}{a.url ? ` — ${a.url}` : ''}</span></span>
                <Badge tone={a.active ? 'good' : 'neutral'}>{t(a.active ? 'asset.active' : 'asset.inactive')}</Badge>
              </li>
            ))}</ul>
          </Panel>
          <Panel title={t('nav.documents')} flush>
            {myDocs.length === 0 ? <EmptyState icon={FileText} title={t('doc.empty')} /> : (
              <ul className="divide-y divide-line">{myDocs.map((x) => (
                <li key={x.id} className="flex items-center justify-between gap-3 px-5 py-3 text-sm">
                  <span className="min-w-0"><b className="block truncate">{x.name}</b><span className="text-muted">{t(`dkind.${x.kind}`)} — {date(x.at)}{x.size ? ` — ${fileSize(x.size)}` : ''}</span></span>
                  {x.verified ? <StatusBadge status="verified" /> : <Button size="sm" variant="subtle" onClick={() => { verify(x.id); toast(t('doc.verifiedToast')); }}>{t('doc.verify')}</Button>}
                </li>
              ))}</ul>
            )}
          </Panel>
        </div>
      )}

      {ret && <ReturnDrawer ret={ret} onClose={() => setOpenRet(null)} />}
      {notice && <NoticeModal taxpayerIds={[tp.id]} onClose={() => setNotice(false)} />}
      {audit && <AuditModal taxpayerId={tp.id} onClose={() => setAudit(false)} />}
    </>
  );
}
