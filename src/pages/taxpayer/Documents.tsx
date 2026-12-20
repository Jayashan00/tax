import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Award, CheckCircle2, FileText, FileUp, Trash2, XCircle } from 'lucide-react';
import { Button, DataTable, EmptyState, Field, IconButton, PageHeader, Panel, StatusBadge } from '@/components/ui';
import { useI18n } from '@/i18n';
import { fileSize } from '@/lib/csv';
import { useTaxpayerData } from '@/lib/hooks';
import { toast, useStore } from '@/store/store';
import type { DocItem } from '@/store/types';

const KINDS: DocItem['kind'][] = ['financial', 'registration', 'identity', 'other'];

export default function Documents() {
  const { t, date } = useI18n();
  const navigate = useNavigate();
  const sid = useStore((s) => s.session?.id)!;
  const allDocs = useStore((s) => s.docs);
  const addDoc = useStore((s) => s.addDoc);
  const removeDoc = useStore((s) => s.removeDoc);
  const issue = useStore((s) => s.issueCertificate);
  const d = useTaxpayerData(sid);
  const [kind, setKind] = useState<DocItem['kind']>('financial');
  const docs = allDocs.filter((x) => x.taxpayerId === sid && x.kind !== 'certificate');
  const certs = allDocs.filter((x) => x.taxpayerId === sid && x.kind === 'certificate');

  // A clearance certificate needs a clean record: nothing unfiled, nothing to fix, nothing overdue.
  const checks: [string, boolean, string][] = [
    ['filed', !d.obs.some((o) => o.state === 'missed'), '/app/returns'],
    ['fixed', !d.obs.some((o) => o.state === 'action'), '/app/returns'],
    ['paid', d.overdue <= 0, '/app/payments'],
  ];
  const eligible = checks.every((c) => c[1]);

  return (
    <>
      <PageHeader title={t('nav.documents')} sub={t('doc.sub')} />
      <div className="grid items-start gap-5 xl:grid-cols-[1.4fr_1fr]">
        <div className="space-y-5">
          <Panel title={t('doc.upload')}>
            <div className="grid items-end gap-4 sm:grid-cols-[14rem_1fr]">
              <Field label={t('doc.kind')}>
                <select className="field" value={kind} onChange={(e) => setKind(e.target.value as DocItem['kind'])}>{KINDS.map((k) => <option key={k} value={k}>{t(`dkind.${k}`)}</option>)}</select>
              </Field>
              <label className="flex h-10 cursor-pointer items-center justify-center gap-2 rounded-md border-2 border-dashed border-line-strong px-4 text-sm font-semibold text-brand transition hover:border-brand hover:bg-brand-soft/40">
                <FileUp className="h-4 w-4" />{t('doc.choose')}
                <input type="file" multiple className="sr-only" onChange={(e) => {
                  Array.from(e.target.files ?? []).forEach((f) => addDoc({ taxpayerId: sid, name: f.name, kind, size: f.size }));
                  if (e.target.files?.length) toast(t('doc.uploaded'));
                  e.target.value = '';
                }} />
              </label>
            </div>
            <p className="mt-3 text-[13px] text-muted">{t('doc.demoNote')}</p>
          </Panel>
          <Panel title={t('doc.list')} flush>
            <DataTable rows={docs} rowId={(x) => x.id} empty={<EmptyState icon={FileText} title={t('doc.empty')} />}
              columns={[
                { id: 'name', header: t('c.name'), cell: (x) => <span className="flex items-center gap-2 font-semibold"><FileText className="h-4 w-4 shrink-0 text-muted" />{x.name}</span> },
                { id: 'kind', header: t('doc.kind'), cell: (x) => t(`dkind.${x.kind}`) },
                { id: 'size', header: t('doc.size'), align: 'right', cell: (x) => fileSize(x.size) },
                { id: 'at', header: t('doc.uploadedOn'), sort: (x) => x.at, cell: (x) => date(x.at) },
                { id: 'st', header: t('c.status'), cell: (x) => <StatusBadge status={x.verified ? 'verified' : 'pending'} /> },
                { id: 'rm', header: '', align: 'right', cell: (x) => (x.verified ? null : <IconButton icon={Trash2} label={t('c.remove')} onClick={() => removeDoc(x.id)} />) },
              ]} />
          </Panel>
        </div>

        <Panel title={<span className="flex items-center gap-2"><Award className="h-5 w-5 text-accent" />{t('cert.title')}</span>} sub={t('cert.sub')}>
          <ul className="space-y-2.5">
            {checks.map(([k, ok, to]) => (
              <li key={k} className="flex items-start gap-2.5 text-sm">
                {ok ? <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-good-ink" /> : <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-critical-ink" />}
                <span>{t(`cert.check.${k}`)} {!ok && <Link to={to} className="link">{t('cert.resolve')}</Link>}</span>
              </li>
            ))}
          </ul>
          <Button className="mt-5 w-full" disabled={!eligible} onClick={() => { const id = issue(sid); toast(t('cert.issuedToast')); navigate(`/app/certificates/${id}`); }}>{t('cert.issue')}</Button>
          {!eligible && <p className="mt-2 text-[13px] text-muted">{t('cert.blocked')}</p>}
          {certs.length > 0 && (
            <ul className="mt-5 divide-y divide-line border-t border-line">
              {certs.map((c) => (
                <li key={c.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                  <span><span className="block font-semibold tabular-nums">{c.certNo}</span><span className="text-[13px] text-muted">{t('cert.validUntil')} {date(c.validUntil!)}</span></span>
                  <Link to={`/app/certificates/${c.id}`} className="link">{t('c.view')}</Link>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
    </>
  );
}
