import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, PencilLine, Printer, Receipt, Trash2, Wallet } from 'lucide-react';
import { ReturnView, SectorBadge } from '@/components/shared';
import { Button, PageHeader, Panel, StatusBadge } from '@/components/ui';
import { useI18n } from '@/i18n';
import { balance, isFiled, needsAction } from '@/lib/tax';
import { toast, useStore } from '@/store/store';

export default function ReturnDetail() {
  const { t, period, money, dateTime } = useI18n();
  const { id } = useParams();
  const navigate = useNavigate();
  const sid = useStore((s) => s.session?.id);
  const ret = useStore((s) => s.returns.find((r) => r.id === id && r.taxpayerId === sid));
  const allPayments = useStore((s) => s.payments);
  const deleteDraft = useStore((s) => s.deleteDraft);
  if (!ret) return <Navigate to="/app/returns" replace />;
  const payments = allPayments.filter((p) => p.returnId === ret.id);

  return (
    <>
      <PageHeader
        back={<Link to="/app/returns" className="no-print mb-2 inline-flex items-center gap-1.5 text-sm font-semibold text-muted hover:text-ink"><ArrowLeft className="h-4 w-4" />{t('nav.returns')}</Link>}
        title={<span className="flex flex-wrap items-center gap-3">{t('ret.title', { period: period(ret.period) })} <SectorBadge sector={ret.sector} /></span>}
        sub={ret.ref}
        actions={
          <>
            {ret.status === 'draft' && <Button variant="ghost" icon={Trash2} onClick={() => { deleteDraft(ret.id); toast(t('ret.draftDeleted'), 'info'); navigate('/app/returns'); }}>{t('ret.deleteDraft')}</Button>}
            {isFiled(ret) && <Button variant="secondary" icon={Printer} onClick={() => window.print()}>{t('c.print')}</Button>}
            {(ret.status === 'draft' || needsAction(ret)) && <Link to={`/app/file/${ret.id}`}><Button variant={needsAction(ret) ? 'primary' : 'secondary'} icon={PencilLine}>{t(ret.status === 'draft' ? 'tpd.continueDraft' : 'ret.amend')}</Button></Link>}
            {isFiled(ret) && !needsAction(ret) && balance(ret) > 0 && <Link to={`/app/payments?pay=${ret.id}`}><Button icon={Wallet}>{t('ret.pay', { amount: money(balance(ret)) })}</Button></Link>}
          </>
        }
      />
      <ReturnView ret={ret} />
      {payments.length > 0 && (
        <Panel title={t('ret.payments')} className="mt-5" flush>
          <ul className="divide-y divide-line">
            {payments.map((p) => (
              <li key={p.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 text-sm">
                <span className="flex items-center gap-3"><Receipt className="h-4 w-4 text-muted" /><span className="font-semibold tabular-nums">{p.receiptNo}</span><span className="text-muted">{dateTime(p.at)} — {t(`method.${p.method}`)}</span></span>
                <span className="flex items-center gap-3"><StatusBadge status={p.status} /><span className="font-bold tabular-nums">{money(p.amount, 2)}</span><Link to={`/app/receipts/${p.id}`} className="link no-print">{t('pay.receipt')}</Link></span>
              </li>
            ))}
          </ul>
        </Panel>
      )}
    </>
  );
}
