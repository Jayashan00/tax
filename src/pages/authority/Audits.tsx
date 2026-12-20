import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import { AuditModal } from '@/components/gov';
import { Avatar, Button, Drawer, Field, IconButton, MoneyInput, PageHeader, StatBand, cx } from '@/components/ui';
import { useI18n } from '@/i18n';
import { AUDIT_STAGES } from '@/lib/ref';
import { toast, useStore } from '@/store/store';
import type { AuditCase, AuditStage } from '@/store/types';

export default function Audits() {
  const { t, short, date } = useI18n();
  const audits = useStore((s) => s.audits);
  const taxpayers = useStore((s) => s.taxpayers);
  const officers = useStore((s) => s.officers);
  const update = useStore((s) => s.updateAudit);
  const [adding, setAdding] = useState(false);
  const [edit, setEdit] = useState<AuditCase | null>(null);
  const [over, setOver] = useState<AuditStage | null>(null);
  const name = (id: string) => taxpayers.find((x) => x.id === id)?.name ?? id;
  const officer = (id: string) => officers.find((o) => o.id === id)?.name ?? '—';
  const move = (a: AuditCase, dir: 1 | -1) => {
    const next = AUDIT_STAGES[AUDIT_STAGES.indexOf(a.stage) + dir];
    if (next) update(a.id, { stage: next });
  };
  const open = audits.filter((a) => a.stage !== 'closed');
  const assessed = audits.reduce((s, a) => s + (a.assessed ?? 0), 0);

  return (
    <>
      <PageHeader title={t('nav.audits')} sub={t('aud.sub')} actions={<Button icon={Plus} onClick={() => setAdding(true)}>{t('aud.open')}</Button>} />
      <StatBand cols={3} items={[
        { label: t('aud.kpi.open'), value: open.length },
        { label: t('aud.kpi.closed'), value: audits.length - open.length },
        { label: t('aud.kpi.assessed'), value: short(assessed), sub: t('aud.kpi.assessedSub') },
      ]} />
      <div className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {AUDIT_STAGES.map((stage, si) => {
          const list = audits.filter((a) => a.stage === stage);
          return (
            <section key={stage} onDragOver={(e) => { e.preventDefault(); setOver(stage); }} onDragLeave={() => setOver(null)}
              onDrop={(e) => { const id = e.dataTransfer.getData('text/plain'); if (id) update(id, { stage }); setOver(null); }}
              className={cx('rounded-lg border border-line bg-surface-2/60 p-3 transition', over === stage && 'border-brand bg-brand-soft/50')}>
              <h2 className="flex items-center justify-between px-1 pb-3 text-sm">
                <span><span className="mr-1.5 tabular-nums text-muted">{si + 1}.</span>{t(`astage.${stage}`)}</span>
                <span className="rounded-full bg-surface px-2 text-xs font-bold text-muted">{list.length}</span>
              </h2>
              <ul className="min-h-24 space-y-2.5">
                {list.map((a) => (
                  <li key={a.id} draggable onDragStart={(e) => e.dataTransfer.setData('text/plain', a.id)} className="cursor-grab rounded-md border border-line bg-surface p-3.5 active:cursor-grabbing">
                    <button type="button" onClick={() => setEdit(a)} className="block w-full text-left">
                      <span className="text-xs font-bold tabular-nums text-muted">{a.ref}</span>
                      <span className="mt-0.5 block font-bold leading-snug">{name(a.taxpayerId)}</span>
                      <span className="mt-1.5 line-clamp-3 block text-[13px] text-muted">{a.reason}</span>
                    </button>
                    {!!a.assessed && <p className="mt-2 text-[13px] font-bold tabular-nums text-serious-ink">{t('aud.assessed')}: {short(a.assessed)}</p>}
                    <div className="mt-3 flex items-center justify-between border-t border-line pt-2">
                      <span className="flex min-w-0 items-center gap-2 text-xs text-muted"><Avatar name={officer(a.officerId)} className="h-6 w-6 text-[10px]" /><span className="truncate">{date(a.openedAt)}</span></span>
                      <span className="flex">
                        <IconButton icon={ChevronLeft} label={t('aud.back')} disabled={si === 0} onClick={() => move(a, -1)} className="h-7 w-7 disabled:opacity-30" />
                        <IconButton icon={ChevronRight} label={t('aud.forward')} disabled={si === AUDIT_STAGES.length - 1} onClick={() => move(a, 1)} className="h-7 w-7 disabled:opacity-30" />
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
      </div>
      <p className="mt-3 text-[13px] text-muted">{t('aud.dragHint')}</p>

      {adding && <AuditModal onClose={() => setAdding(false)} />}
      {edit && (
        <Drawer title={<>{edit.ref} — {name(edit.taxpayerId)}</>} sub={<Link to={`/gov/taxpayers/${edit.taxpayerId}`} className="link">{t('aud.viewTaxpayer')}</Link>} onClose={() => setEdit(null)}
          footer={<><Button variant="ghost" onClick={() => setEdit(null)}>{t('c.cancel')}</Button><Button onClick={() => { update(edit.id, { stage: edit.stage, findings: edit.findings, assessed: edit.assessed, officerId: edit.officerId }); toast(t('aud.saved')); setEdit(null); }}>{t('c.save')}</Button></>}>
          <div className="space-y-4 rounded-lg border border-line bg-surface p-5">
            <div><p className="text-[13px] font-semibold">{t('aud.reason')}</p><p className="mt-1 text-sm text-muted">{edit.reason}</p></div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label={t('aud.stage')}>
                <select className="field" value={edit.stage} onChange={(e) => setEdit({ ...edit, stage: e.target.value as AuditStage })}>{AUDIT_STAGES.map((s) => <option key={s} value={s}>{t(`astage.${s}`)}</option>)}</select>
              </Field>
              <Field label={t('aud.officer')}>
                <select className="field" value={edit.officerId} onChange={(e) => setEdit({ ...edit, officerId: e.target.value })}>{officers.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}</select>
              </Field>
            </div>
            <Field label={t('aud.findings')}><textarea className="field min-h-[130px]" value={edit.findings ?? ''} onChange={(e) => setEdit({ ...edit, findings: e.target.value })} /></Field>
            <Field label={t('aud.assessed')} hint={t('aud.assessedHint')}><MoneyInput value={edit.assessed ?? 0} onChange={(n) => setEdit({ ...edit, assessed: n })} /></Field>
          </div>
        </Drawer>
      )}
    </>
  );
}
