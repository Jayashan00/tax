import { Link, Navigate, useParams } from 'react-router-dom';
import { ArrowLeft, Printer } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { BrandMark } from '@/components/Shell';
import { Slip, SlipRow, SlipRule } from '@/components/Slip';
import { Button, Stamp } from '@/components/ui';
import { useI18n } from '@/i18n';
import { useStore } from '@/store/store';

export default function Receipt() {
  const { t, money, dateTime, period } = useI18n();
  const { id } = useParams();
  const sid = useStore((s) => s.session?.id);
  const p = useStore((s) => s.payments.find((x) => x.id === id && x.taxpayerId === sid));
  const ret = useStore((s) => s.returns.find((r) => r.id === p?.returnId));
  const tp = useStore((s) => s.taxpayers.find((x) => x.id === sid));
  if (!p || !tp) return <Navigate to="/app/payments" replace />;
  const verifyUrl = `${window.location.origin}/verify/${p.receiptNo}`;

  return (
    <div className="mx-auto max-w-[520px]">
      <div className="no-print mb-5 flex items-center justify-between">
        <Link to="/app/payments" className="inline-flex items-center gap-1.5 text-sm font-semibold text-muted hover:text-ink"><ArrowLeft className="h-4 w-4" />{t('nav.payments')}</Link>
        <Button variant="secondary" icon={Printer} onClick={() => window.print()}>{t('c.print')}</Button>
      </div>
      <Slip>
        <div className="flex items-start justify-between gap-4">
          <BrandMark />
          <Stamp status={p.status === 'success' ? 'paid' : p.status} label={t(p.status === 'success' ? 'st.paid' : `st.${p.status}`)} />
        </div>
        <h1 className="mt-6 text-xl">{t('rcp.title')}</h1>
        <p className="font-bold tabular-nums text-muted">{p.receiptNo}</p>
        <SlipRule />
        <SlipRow label={t('c.taxpayer')} value={tp.name} />
        <SlipRow label={t('c.tin')} value={tp.tin} />
        <SlipRow label={t('c.period')} value={ret ? period(ret.period) : '—'} />
        <SlipRow label={t('rcp.returnRef')} value={ret?.ref ?? '—'} />
        <SlipRow label={t('rcp.paidOn')} value={dateTime(p.at)} />
        <SlipRow label={t('pay.method')} value={t(`method.${p.method}`)} />
        <SlipRow label={t('rcp.payRef')} value={p.ref} />
        <SlipRule />
        <SlipRow label={t('rcp.amount')} value={money(p.amount, 2)} strong />
        <SlipRule />
        <div className="flex items-center gap-4 pt-1">
          <div className="rounded-md bg-white p-1.5"><QRCodeSVG value={verifyUrl} size={84} /></div>
          <p className="text-[13px] text-muted">{t('rcp.verify')} <span className="break-all font-semibold text-ink">{verifyUrl}</span></p>
        </div>
        <p className="mt-5 text-xs text-faint">{t('rcp.demo')}</p>
      </Slip>
    </div>
  );
}
