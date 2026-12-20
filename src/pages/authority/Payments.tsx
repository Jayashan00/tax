import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CheckCheck, Download, Landmark, Undo2 } from 'lucide-react';
import { Donut } from '@/components/charts';
import { Button, DataTable, EmptyState, KeyVal, Modal, PageHeader, Panel, SearchInput, StatBand, StatusBadge, Tabs } from '@/components/ui';
import { useI18n } from '@/i18n';
import { useGov } from '@/lib/analytics';
import { downloadCsv } from '@/lib/csv';
import { toast, useStore } from '@/store/store';
import type { Payment } from '@/store/types';

type Tab = 'all' | 'pending' | 'unreconciled' | 'refunded';

export default function Payments() {
  const { t, money, short, dateTime, periodShort } = useI18n();
  const [sp, setSp] = useSearchParams();
  const g = useGov();
  const confirm = useStore((s) => s.confirmPayment);
  const reconcile = useStore((s) => s.reconcile);
  const refund = useStore((s) => s.refund);
  const tab = (sp.get('tab') as Tab) || 'all';
  const [q, setQ] = useState('');
  const [method, setMethod] = useState('all');
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [refundFor, setRefundFor] = useState<Payment | null>(null);
  const name = (p: Payment) => g.tpMap.get(p.taxpayerId)?.name ?? '';

  const sets: Record<Tab, Payment[]> = useMemo(() => ({
    all: g.payments,
    pending: g.pendingTransfers,
    unreconciled: g.unreconciled,
    refunded: g.payments.filter((p) => p.status === 'refunded'),
  }), [g.payments, g.pendingTransfers, g.unreconciled]);
  const rows = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return sets[tab].filter((p) => (method === 'all' || p.method === method) && (!needle || `${p.receiptNo} ${p.ref} ${name(p)}`.toLowerCase().includes(needle)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sets, tab, method, q]);
  const pendingSum = g.pendingTransfers.reduce((s, p) => s + p.amount, 0);
  const unrecSum = g.unreconciled.reduce((s, p) => s + p.amount, 0);
  const exportCsv = () =>
    downloadCsv('collections.csv', [
      [t('rcp.no'), t('rcp.payRef'), t('c.taxpayer'), t('c.date'), t('pay.method'), t('c.amount'), t('c.status'), t('gpay.reconciled')],
      ...rows.map((p) => [p.receiptNo, p.ref, name(p), p.at, t(`method.${p.method}`), p.amount, t(`st.${p.status}`), p.reconciled ? '✓' : '']),
    ]);

  return (
    <>
      <PageHeader title={t('nav.collections')} sub={t('gpay.sub')} actions={<Button variant="secondary" icon={Download} onClick={exportCsv}>{t('c.exportCsv')}</Button>} />
      <div className="grid gap-5 xl:grid-cols-[1.6fr_1fr]">
        <StatBand cols={4} items={[
          { label: t('gpay.kpi.today'), value: short(g.collectedToday) },
          { label: t('gov.kpi.month'), value: short(g.collectedMonth) },
          { label: t('gpay.kpi.pending'), value: short(pendingSum), sub: t('gpay.kpi.transfers', { n: g.pendingTransfers.length }), tone: g.pendingTransfers.length ? 'warn' : undefined },
          { label: t('gpay.kpi.unreconciled'), value: short(unrecSum), sub: t('gpay.kpi.payments', { n: g.unreconciled.length }) },
        ]} />
        <Panel title={t('gpay.byMethod')}>
          <Donut size={120} data={[
            { label: t('method.bank'), value: Math.round(g.method.bank / 1e6), color: 'var(--c1)' },
            { label: t('method.card'), value: Math.round(g.method.card / 1e6), color: 'var(--c2)' },
            { label: t('method.qr'), value: Math.round(g.method.qr / 1e6), color: 'var(--c3)' },
          ]} />
          <p className="mt-3 text-xs text-muted">{t('gpay.byMethodNote')}</p>
        </Panel>
      </div>

      <Panel flush className="mt-5">
        <div className="px-5 pt-2">
          <Tabs value={tab} onChange={(v) => { setSp(v === 'all' ? {} : { tab: v }, { replace: true }); setPicked(new Set()); }}
            tabs={(['all', 'pending', 'unreconciled', 'refunded'] as Tab[]).map((k) => ({ id: k, label: t(`gpay.tab.${k}`), count: sets[k].length }))} />
        </div>
        <div className="flex flex-wrap items-center gap-2.5 border-b border-line px-5 py-3">
          <SearchInput value={q} onChange={setQ} placeholder={t('gpay.search')} />
          <select className="field h-9 w-auto" value={method} onChange={(e) => setMethod(e.target.value)} aria-label={t('pay.method')}>
            <option value="all">{t('gpay.anyMethod')}</option>{['bank', 'card', 'qr'].map((m) => <option key={m} value={m}>{t(`method.${m}`)}</option>)}
          </select>
          {picked.size > 0 && <Button size="sm" icon={CheckCheck} className="ml-auto" onClick={() => { reconcile([...picked]); toast(t('gpay.reconciledToast', { n: picked.size })); setPicked(new Set()); }}>{t('gpay.reconcile', { n: picked.size })}</Button>}
        </div>
        <DataTable rows={rows} rowId={(p) => p.id} pageSize={12} initialSort={{ id: 'at', dir: 'desc' }}
          selected={picked} onSelect={setPicked} selectable={(p) => p.status === 'success' && !p.reconciled}
          empty={<EmptyState icon={Landmark} title={t('c.noResults')} />}
          columns={[
            { id: 'tp', header: t('c.taxpayer'), sort: (p) => name(p), cell: (p) => <><Link to={`/gov/taxpayers/${p.taxpayerId}`} className="block font-bold hover:text-brand">{name(p)}</Link><span className="text-[13px] tabular-nums text-muted">{p.receiptNo}</span></> },
            { id: 'period', header: t('c.period'), cell: (p) => { const r = g.retMap.get(p.returnId); return r ? periodShort(r.period) : '—'; } },
            { id: 'method', header: t('pay.method'), cell: (p) => t(`method.${p.method}`) },
            { id: 'amount', header: t('c.amount'), align: 'right', sort: (p) => p.amount, cell: (p) => <b>{money(p.amount)}</b> },
            { id: 'at', header: t('c.date'), sort: (p) => p.at, cell: (p) => dateTime(p.at) },
            { id: 'status', header: t('c.status'), cell: (p) => <StatusBadge status={p.status} /> },
            { id: 'rec', header: t('gpay.reconciled'), cell: (p) => (p.status === 'success' ? <StatusBadge status={p.reconciled ? 'reconciled' : 'unreconciled'} /> : '—') },
            {
              id: 'act', header: '', align: 'right',
              cell: (p) => p.status === 'pending' ? <Button size="sm" onClick={() => { confirm(p.id); toast(t('gpay.confirmedToast')); }}>{t('gpay.confirm')}</Button>
                : p.status === 'success' ? <Button size="sm" variant="ghost" icon={Undo2} onClick={() => setRefundFor(p)}>{t('gpay.refund')}</Button> : null,
            },
          ]} />
      </Panel>

      {refundFor && (
        <Modal title={t('gpay.refund.title')} onClose={() => setRefundFor(null)}
          footer={<><Button variant="ghost" onClick={() => setRefundFor(null)}>{t('c.cancel')}</Button><Button variant="danger" onClick={() => { refund(refundFor.id); toast(t('gpay.refundedToast'), 'info'); setRefundFor(null); }}>{t('gpay.refund.confirm', { amount: money(refundFor.amount) })}</Button></>}>
          <KeyVal items={[[t('c.taxpayer'), name(refundFor)], [t('rcp.no'), refundFor.receiptNo], [t('c.amount'), money(refundFor.amount, 2)], [t('pay.method'), t(`method.${refundFor.method}`)]]} />
          <p className="mt-4 text-sm text-muted">{t('gpay.refund.text')}</p>
        </Modal>
      )}
    </>
  );
}
