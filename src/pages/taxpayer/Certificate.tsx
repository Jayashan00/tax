import { Link, Navigate, useParams } from 'react-router-dom';
import { ArrowLeft, Printer } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { BrandMark } from '@/components/Shell';
import { Button, KeyVal, Stamp } from '@/components/ui';
import { useI18n } from '@/i18n';
import { useStore } from '@/store/store';

export default function Certificate() {
  const { t, date } = useI18n();
  const { id } = useParams();
  const sid = useStore((s) => s.session?.id);
  const c = useStore((s) => s.docs.find((x) => x.id === id && x.taxpayerId === sid && x.kind === 'certificate'));
  const tp = useStore((s) => s.taxpayers.find((x) => x.id === sid));
  if (!c || !tp) return <Navigate to="/app/documents" replace />;
  const url = `${window.location.origin}/verify/${c.certNo}`;
  const valid = new Date(c.validUntil!) > new Date();

  return (
    <div className="mx-auto max-w-[720px]">
      <div className="no-print mb-5 flex items-center justify-between">
        <Link to="/app/documents" className="inline-flex items-center gap-1.5 text-sm font-semibold text-muted hover:text-ink"><ArrowLeft className="h-4 w-4" />{t('nav.documents')}</Link>
        <Button variant="secondary" icon={Printer} onClick={() => window.print()}>{t('c.print')}</Button>
      </div>
      <article className="print-area relative overflow-hidden rounded-lg border-2 border-ink bg-surface p-8 sm:p-12">
        <p className="pointer-events-none absolute inset-0 flex select-none items-center justify-center text-[7rem] font-extrabold text-ink/[0.05]" aria-hidden>DEMO</p>
        <div className="relative">
          <div className="flex items-start justify-between gap-4">
            <BrandMark />
            <Stamp status={valid ? 'verified' : 'missed'} label={t(valid ? 'st.valid' : 'st.expired')} />
          </div>
          <h1 className="display mt-10 text-3xl">{t('cert.docTitle')}</h1>
          <p className="mt-1 font-bold tabular-nums text-muted">{c.certNo}</p>
          <p className="mt-8 max-w-[60ch] text-lg leading-relaxed">{t('cert.statement', { name: tp.name, tin: tp.tin, date: date(c.at) })}</p>
          <div className="mt-8 border-y border-line py-5">
            <KeyVal cols={3} items={[[t('c.taxpayer'), tp.name], [t('c.tin'), tp.tin], [t('c.sector'), t(`sector.${tp.sector}`)], [t('cert.issued'), date(c.at)], [t('cert.validUntil'), date(c.validUntil!)], [t('c.address'), tp.address]]} />
          </div>
          <div className="mt-6 flex items-center gap-4">
            <div className="rounded-md bg-white p-1.5"><QRCodeSVG value={url} size={88} /></div>
            <p className="text-[13px] text-muted">{t('rcp.verify')} <span className="break-all font-semibold text-ink">{url}</span></p>
          </div>
          <p className="mt-6 text-xs text-faint">{t('cert.demo')}</p>
        </div>
      </article>
    </div>
  );
}
