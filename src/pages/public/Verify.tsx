import { useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import { SearchCheck, SearchX } from 'lucide-react';
import { PublicBar } from '@/components/Shell';
import { Button, Callout, KeyVal, Stamp } from '@/components/ui';
import { useI18n } from '@/i18n';
import { useStore } from '@/store/store';

/** Public check: anyone holding a receipt or certificate number can confirm it. */
export default function Verify() {
  const { t, money, dateTime, date, period } = useI18n();
  const params = useParams();
  const payments = useStore((s) => s.payments);
  const docs = useStore((s) => s.docs);
  const returns = useStore((s) => s.returns);
  const taxpayers = useStore((s) => s.taxpayers);
  const [q, setQ] = useState(params.ref ?? '');
  const [asked, setAsked] = useState(params.ref ?? '');

  const hit = useMemo(() => {
    const k = asked.trim().toUpperCase();
    if (!k) return null;
    const name = (id: string) => taxpayers.find((x) => x.id === id)?.name ?? '—';
    const p = payments.find((x) => x.receiptNo === k || x.ref === k);
    if (p) {
      const r = returns.find((x) => x.id === p.returnId);
      return { kind: 'receipt', status: p.status, rows: [[t('rcp.no'), p.receiptNo], [t('c.taxpayer'), name(p.taxpayerId)], [t('c.amount'), money(p.amount, 2)], [t('rcp.paidOn'), dateTime(p.at)], [t('c.period'), r ? period(r.period) : '—'], [t('pay.method'), t(`method.${p.method}`)]] as [string, string][] };
    }
    const c = docs.find((x) => x.certNo === k);
    if (c) {
      const valid = new Date(c.validUntil!) > new Date();
      return { kind: 'certificate', status: valid ? 'verified' : 'missed', rows: [[t('cert.no'), c.certNo!], [t('c.taxpayer'), name(c.taxpayerId)], [t('cert.issued'), date(c.at)], [t('cert.validUntil'), date(c.validUntil!)]] as [string, string][] };
    }
    return { kind: 'none', status: 'missed', rows: [] as [string, string][] };
  }, [asked, payments, docs, returns, taxpayers, t, money, dateTime, date, period]);

  return (
    <div className="page-in min-h-screen">
      <PublicBar />
      <div className="mx-auto max-w-[640px] px-4 py-14 sm:px-6">
        <h1 className="display text-3xl">{t('ver.title')}</h1>
        <p className="mt-2 text-muted">{t('ver.sub')}</p>
        <form className="mt-7 flex gap-2" onSubmit={(e) => { e.preventDefault(); setAsked(q); }}>
          <input className="field h-12 flex-1 text-base uppercase" value={q} onChange={(e) => setQ(e.target.value)} placeholder="RCP-2026-001234" aria-label={t('ver.label')} />
          <Button type="submit" size="lg">{t('ver.check')}</Button>
        </form>
        {hit && hit.kind === 'none' && <Callout className="mt-6" tone="critical" icon={SearchX} title={t('ver.none.title')}>{t('ver.none.text')}</Callout>}
        {hit && hit.kind !== 'none' && (
          <div className="mt-6 rounded-xl border border-line bg-surface p-6">
            <div className="mb-5 flex items-center justify-between gap-4">
              <p className="flex items-center gap-2 text-lg font-bold"><SearchCheck className="h-6 w-6 text-good-ink" />{t(`ver.found.${hit.kind}`)}</p>
              <Stamp status={hit.status} label={hit.kind === 'receipt' ? t(`st.${hit.status}`) : t(hit.status === 'verified' ? 'st.valid' : 'st.expired')} />
            </div>
            <KeyVal items={hit.rows} />
            <p className="mt-5 text-[13px] text-muted">{t('ver.demo')}</p>
          </div>
        )}
      </div>
    </div>
  );
}
