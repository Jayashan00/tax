import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Banknote, CheckCircle2, CreditCard, Download, Loader2, QrCode, ShieldCheck, Wallet } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { Button, Callout, DataTable, EmptyState, Field, KeyVal, Modal, MoneyInput, PageHeader, Panel, Stamp, StatBand, StatusBadge, cx } from '@/components/ui';
import { useI18n } from '@/i18n';
import { downloadCsv } from '@/lib/csv';
import { payStatusOf, useTaxpayerData } from '@/lib/hooks';
import { balance, dueDate, isFiled, isOverdue, needsAction } from '@/lib/tax';
import { toast, useStore } from '@/store/store';
import type { PaymentMethod, TaxReturn } from '@/store/types';

const METHODS: [PaymentMethod, typeof CreditCard][] = [['card', CreditCard], ['bank', Banknote], ['qr', QrCode]];

function PayModal({ ret, onClose }: { ret: TaxReturn; onClose: () => void }) {
  const { t, money, period } = useI18n();
  const pay = useStore((s) => s.pay);
  const payments = useStore((s) => s.payments);
  const due = balance(ret);
  const [amount, setAmount] = useState(due);
  const [method, setMethod] = useState<PaymentMethod>('card');
  const [stage, setStage] = useState<'form' | 'confirm' | 'busy' | 'done'>('form');
  const [payId, setPayId] = useState('');
  const paid = payments.find((p) => p.id === payId);
  const bad = amount <= 0 || amount > due + 0.005;

  const run = () => {
    setStage('busy');
    setTimeout(() => {
      setPayId(pay(ret.id, Math.min(amount, due), method));
      setStage('done');
    }, 1300);
  };

  return (
    <Modal title={t('pay.modal.title', { period: period(ret.period) })} onClose={onClose}
      footer={
        stage === 'form' ? <><Button variant="ghost" onClick={onClose}>{t('c.cancel')}</Button><Button disabled={bad} onClick={() => setStage('confirm')}>{t('c.continue')}</Button></>
        : stage === 'confirm' ? <><Button variant="ghost" onClick={() => setStage('form')}>{t('c.back')}</Button><Button onClick={run}>{t(method === 'bank' ? 'pay.bank.confirm' : 'pay.confirm', { amount: money(amount, 2) })}</Button></>
        : stage === 'done' ? <><Button variant="secondary" onClick={onClose}>{t('c.done')}</Button><Link to={`/app/receipts/${payId}`}><Button>{t('pay.viewReceipt')}</Button></Link></>
        : undefined
      }>
      {stage === 'form' && (
        <div className="space-y-5">
          <div className="rounded-lg bg-surface-2 p-4"><KeyVal items={[[t('c.reference'), ret.ref], [t('calc.balance'), money(due, 2)]]} /></div>
          <Field label={t('pay.amount')} hint={t('pay.amountHint')} error={bad && t('pay.amountBad', { amount: money(due, 2) })}><MoneyInput value={amount} onChange={setAmount} /></Field>
          <fieldset>
            <legend className="mb-2 text-[13px] font-semibold">{t('pay.method')}</legend>
            <div className="grid gap-2.5 sm:grid-cols-3">
              {METHODS.map(([m, I]) => (
                <button key={m} type="button" aria-pressed={method === m} onClick={() => setMethod(m)} className={cx('rounded-lg border-2 p-3.5 text-left transition', method === m ? 'border-brand bg-brand-soft' : 'border-line hover:border-line-strong')}>
                  <I className="h-5 w-5 text-brand" />
                  <span className="mt-2 block text-sm font-bold">{t(`method.${m}`)}</span>
                  <span className="block text-xs text-muted">{t(`method.${m}.d`)}</span>
                </button>
              ))}
            </div>
          </fieldset>
        </div>
      )}
      {stage === 'confirm' && (
        <div className="space-y-4">
          <Callout tone="accent" icon={ShieldCheck} title={t('pay.sandbox.title')}>{t('pay.sandbox.text')}</Callout>
          {method === 'card' && <div className="rounded-lg border border-line p-4"><KeyVal items={[[t('pay.card.test'), '•••• •••• •••• 4242'], [t('c.amount'), money(amount, 2)]]} /></div>}
          {method === 'bank' && (
            <div className="rounded-lg border border-line p-4">
              <KeyVal items={[[t('pay.bank.account'), 'VariHub Collections (Demo) — 000 123 4567'], [t('pay.bank.quote'), ret.ref], [t('c.amount'), money(amount, 2)]]} />
              <p className="mt-3 text-[13px] text-muted">{t('pay.bank.note')}</p>
            </div>
          )}
          {method === 'qr' && (
            <div className="flex flex-col items-center gap-3 rounded-lg border border-line p-5 text-center">
              <div className="rounded-lg bg-white p-3"><QRCodeSVG value={`DEMO-QR|${ret.ref}|${amount.toFixed(2)}|LKR`} size={156} /></div>
              <p className="text-sm text-muted">{t('pay.qr.note')}</p>
            </div>
          )}
        </div>
      )}
      {stage === 'busy' && <div className="flex flex-col items-center gap-4 py-10 text-muted"><Loader2 className="h-9 w-9 animate-spin text-brand" /><p className="font-semibold">{t('pay.processing')}</p></div>}
      {stage === 'done' && paid && (
        <div className="flex flex-col items-center py-4 text-center">
          <Stamp status={paid.status === 'success' ? 'paid' : 'pending'} label={t(paid.status === 'success' ? 'st.paid' : 'st.pending')} animate className="text-xl" />
          <p className="mt-7 text-lg font-bold">{t(paid.status === 'success' ? 'pay.done.title' : 'pay.done.pendingTitle')}</p>
          <p className="mt-1 max-w-sm text-sm text-muted">{t(paid.status === 'success' ? 'pay.done.text' : 'pay.done.pendingText')}</p>
          <div className="mt-5 w-full rounded-lg bg-surface-2 p-4 text-left"><KeyVal items={[[t('rcp.no'), paid.receiptNo], [t('c.amount'), money(paid.amount, 2)]]} /></div>
        </div>
      )}
    </Modal>
  );
}

export default function Payments() {
  const { t, money, short, period, date, dateTime } = useI18n();
  const navigate = useNavigate();
  const [sp, setSp] = useSearchParams();
  const sid = useStore((s) => s.session?.id);
  const d = useTaxpayerData(sid);
  const [payFor, setPayFor] = useState<string | null>(null);
  useEffect(() => {
    const want = sp.get('pay');
    if (want) {
      const r = d.returns.find((x) => x.id === want);
      if (r && isFiled(r) && balance(r) > 0.005) setPayFor(want);
      setSp({}, { replace: true });
    }
  }, [sp, setSp, d.returns]);
  const open = d.returns.filter((r) => isFiled(r) && balance(r) > 0.005);
  const target = d.returns.find((r) => r.id === payFor);
  const retOf = (id: string) => d.returns.find((r) => r.id === id);
  const exportCsv = () =>
    downloadCsv('payments.csv', [
      [t('rcp.no'), t('c.date'), t('c.period'), t('pay.method'), t('c.amount'), t('c.status')],
      ...d.payments.map((p) => [p.receiptNo, p.at.slice(0, 10), retOf(p.returnId)?.period, t(`method.${p.method}`), p.amount, t(`st.${p.status}`)]),
    ]);

  return (
    <>
      <PageHeader title={t('nav.payments')} sub={t('pay.sub')} actions={<Button variant="secondary" icon={Download} onClick={exportCsv}>{t('c.exportCsv')}</Button>} />
      <StatBand items={[
        { label: t('tpd.kpi.outstanding'), value: short(d.outstanding), icon: Wallet },
        { label: t('st.overdue'), value: short(d.overdue), tone: d.overdue > 0 ? 'critical' : undefined, sub: d.overdue > 0 ? t('pay.overdueSub', { pct: d.rules.interestMonthlyPct }) : t('tpd.kpi.noneOverdue') },
        { label: t('pay.kpi.pending'), value: short(d.pendingPay), sub: t('pay.kpi.pendingSub') },
        { label: t('tpd.kpi.paid'), value: short(d.paidTotal), sub: t('tpd.kpi.last12') },
      ]} />

      <Panel title={t('pay.open.title')} className="mt-5" flush>
        {open.length === 0 ? <EmptyState icon={CheckCircle2} title={t('pay.open.empty')} text={t('pay.open.emptyText')} /> : (
          <ul className="divide-y divide-line">
            {open.map((r) => {
              const overdue = isOverdue(r, d.rules);
              return (
                <li key={r.id} className="flex flex-wrap items-center gap-x-6 gap-y-3 px-5 py-4">
                  <div className="min-w-[12rem] flex-1">
                    <Link to={`/app/returns/${r.id}`} className="font-bold hover:text-brand">{period(r.period)}</Link>
                    <p className="text-[13px] text-muted">{r.ref} — {t('file.period.due', { date: date(dueDate(r.period, d.rules)) })}</p>
                  </div>
                  <div className="flex items-center gap-2"><StatusBadge status={r.status} /><StatusBadge status={payStatusOf(r, overdue)} /></div>
                  <p className="min-w-[9rem] text-right text-lg font-bold tabular-nums">{money(balance(r), 2)}</p>
                  {needsAction(r) ? <Link to={`/app/file/${r.id}`}><Button variant="secondary">{t('ret.amend')}</Button></Link> : <Button variant={overdue ? 'danger' : 'primary'} onClick={() => setPayFor(r.id)}>{t('c.payNow')}</Button>}
                </li>
              );
            })}
          </ul>
        )}
      </Panel>

      <Panel title={t('pay.history.title')} className="mt-5" flush>
        <DataTable rows={d.payments} rowId={(p) => p.id} onRowClick={(p) => navigate(`/app/receipts/${p.id}`)} initialSort={{ id: 'at', dir: 'desc' }}
          empty={<EmptyState icon={Wallet} title={t('pay.history.empty')} />}
          columns={[
            { id: 'no', header: t('rcp.no'), cell: (p) => <span className="font-semibold tabular-nums">{p.receiptNo}</span> },
            { id: 'at', header: t('c.date'), sort: (p) => p.at, cell: (p) => dateTime(p.at) },
            { id: 'period', header: t('c.period'), cell: (p) => { const r = retOf(p.returnId); return r ? period(r.period) : '—'; } },
            { id: 'method', header: t('pay.method'), cell: (p) => t(`method.${p.method}`) },
            { id: 'amount', header: t('c.amount'), align: 'right', sort: (p) => p.amount, cell: (p) => <span className="font-semibold">{money(p.amount, 2)}</span> },
            { id: 'status', header: t('c.status'), cell: (p) => <StatusBadge status={p.status} /> },
          ]} />
      </Panel>
      {target && <PayModal ret={target} onClose={() => setPayFor(null)} />}
    </>
  );
}
