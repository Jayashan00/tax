import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Download, FilePlus2, FileText } from 'lucide-react';
import { Button, Callout, DataTable, EmptyState, PageHeader, Panel, StatusBadge, Tabs } from '@/components/ui';
import { useI18n } from '@/i18n';
import { downloadCsv } from '@/lib/csv';
import { payStatusOf, useTaxpayerData } from '@/lib/hooks';
import { balance, dueDate, isFiled, isOverdue, needsAction } from '@/lib/tax';
import { useStore } from '@/store/store';

type Tab = 'all' | 'action' | 'review' | 'approved' | 'draft';

export default function Returns() {
  const { t, money, period, date } = useI18n();
  const navigate = useNavigate();
  const sid = useStore((s) => s.session?.id);
  const d = useTaxpayerData(sid);
  const [tab, setTab] = useState<Tab>('all');
  const sets: Record<Tab, typeof d.returns> = {
    all: d.returns,
    action: d.returns.filter(needsAction),
    review: d.returns.filter((r) => r.status === 'submitted'),
    approved: d.returns.filter((r) => r.status === 'approved'),
    draft: d.returns.filter((r) => r.status === 'draft'),
  };
  const unfiled = d.obs.filter((o) => !o.ret);
  const exportCsv = () =>
    downloadCsv('returns.csv', [
      [t('c.reference'), t('c.period'), t('calc.taxable'), t('c.taxDue'), t('calc.paid'), t('c.status')],
      ...d.returns.map((r) => [r.ref, r.period, r.taxable, r.totalDue, r.paid, t(`st.${r.status}`)]),
    ]);

  return (
    <>
      <PageHeader title={t('nav.returns')} sub={t('rets.sub')}
        actions={<><Button variant="secondary" icon={Download} onClick={exportCsv}>{t('c.exportCsv')}</Button><Link to="/app/file"><Button icon={FilePlus2}>{t('nav.file')}</Button></Link></>} />

      {unfiled.length > 0 && (
        <Callout tone={unfiled.some((o) => o.state === 'missed') ? 'critical' : 'accent'} className="mb-5" title={t('rets.unfiled', { n: unfiled.length })}>
          <span className="flex flex-wrap gap-2 pt-1.5">
            {unfiled.map((o) => (
              <Link key={o.period} to={`/app/file?period=${o.period}`} className="rounded-full bg-surface px-3 py-1 text-[13px] font-semibold text-ink hover:text-brand">{period(o.period)}</Link>
            ))}
          </span>
        </Callout>
      )}

      <Panel flush>
        <div className="px-5 pt-2">
          <Tabs value={tab} onChange={setTab} tabs={(['all', 'action', 'review', 'approved', 'draft'] as Tab[]).map((k) => ({ id: k, label: t(`rets.tab.${k}`), count: sets[k].length }))} />
        </div>
        <DataTable rows={sets[tab]} rowId={(r) => r.id} onRowClick={(r) => navigate(r.status === 'draft' ? `/app/file/${r.id}` : `/app/returns/${r.id}`)}
          initialSort={{ id: 'period', dir: 'desc' }}
          empty={<EmptyState icon={FileText} title={t('rets.empty')} />}
          columns={[
            { id: 'ref', header: t('c.reference'), cell: (r) => <span className="font-semibold tabular-nums">{r.ref}</span> },
            { id: 'period', header: t('c.period'), sort: (r) => r.period, cell: (r) => period(r.period) },
            { id: 'duedate', header: t('c.dueDate'), cell: (r) => date(dueDate(r.period, d.rules)) },
            { id: 'taxable', header: t('calc.taxable'), align: 'right', sort: (r) => r.taxable, cell: (r) => money(r.taxable) },
            { id: 'due', header: t('c.taxDue'), align: 'right', sort: (r) => r.totalDue, cell: (r) => <span className="font-semibold">{money(r.totalDue)}</span> },
            { id: 'status', header: t('c.status'), cell: (r) => <StatusBadge status={r.status} /> },
            { id: 'pay', header: t('c.payment'), cell: (r) => (isFiled(r) ? <StatusBadge status={payStatusOf(r, isOverdue(r, d.rules))} /> : '—') },
            {
              id: 'act', header: '', align: 'right',
              cell: (r) => (
                <span onClick={(e) => e.stopPropagation()}>
                  {r.status === 'draft' ? <Link to={`/app/file/${r.id}`}><Button size="sm" variant="subtle">{t('tpd.continueDraft')}</Button></Link>
                    : needsAction(r) ? <Link to={`/app/file/${r.id}`}><Button size="sm" variant="subtle">{t('ret.amend')}</Button></Link>
                    : balance(r) > 0 ? <Link to={`/app/payments?pay=${r.id}`}><Button size="sm">{t('c.payNow')}</Button></Link> : null}
                </span>
              ),
            },
          ]} />
      </Panel>
    </>
  );
}
