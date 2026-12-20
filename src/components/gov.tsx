// Pieces shared across the authority console.
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, CornerUpLeft, XCircle } from 'lucide-react';
import { useI18n } from '@/i18n';
import { isFiled } from '@/lib/tax';
import { toast, useStore } from '@/store/store';
import type { LogEntry, NoticeType, TaxReturn } from '@/store/types';
import { ReturnView, SectorBadge } from './shared';
import { Badge, Button, Callout, Drawer, Field, Meter, Modal, cx } from './ui';

export function LogLine({ e }: { e: LogEntry }) {
  const { t, money, ago } = useI18n();
  const detail = e.action === 'payment_made' && e.detail ? money(Number(e.detail)) : e.detail;
  return (
    <div className="flex gap-3 text-sm">
      <span className={cx('mt-1.5 h-2 w-2 shrink-0 rounded-full', e.role === 'officer' ? 'bg-brand' : e.role === 'taxpayer' ? 'bg-accent' : 'bg-faint')} aria-hidden />
      <p className="min-w-0 flex-1 leading-snug">
        <b className="font-bold">{e.actor}</b> <span className="text-muted">{t(`log.${e.action}`)}</span>{' '}
        {e.target !== '—' && <span className="font-semibold tabular-nums">{e.target}</span>}
        {detail && <span className="text-muted"> — {detail}</span>}
        <span className="block text-xs text-faint">{ago(e.at)}</span>
      </p>
    </div>
  );
}

export function RiskMeter({ score, level }: { score: number; level: 'low' | 'medium' | 'high' }) {
  const tone = level === 'high' ? 'critical' : level === 'medium' ? 'warn' : 'good';
  return (
    <span className="flex items-center gap-2">
      <Meter value={score / 100} tone={tone} className="w-14" />
      <span className="w-6 text-right text-[13px] font-bold tabular-nums">{score}</span>
    </span>
  );
}

/** Review a return: full detail plus the approve / amend / reject decision. */
export function ReturnDrawer({ ret, onClose }: { ret: TaxReturn; onClose: () => void }) {
  const { t, period, pct } = useI18n();
  const review = useStore((s) => s.reviewReturn);
  const tp = useStore((s) => s.taxpayers.find((x) => x.id === ret.taxpayerId));
  const prev = useStore((s) => s.returns.filter((r) => r.taxpayerId === ret.taxpayerId && isFiled(r) && r.period < ret.period).sort((a, b) => b.period.localeCompare(a.period))[0]);
  const [mode, setMode] = useState<null | 'amend_requested' | 'rejected'>(null);
  const [note, setNote] = useState('');
  const change = prev && prev.gross > 0 ? (ret.gross - prev.gross) / prev.gross : null;
  const decide = (d: 'approved' | 'amend_requested' | 'rejected') => {
    review(ret.id, d, note.trim() || undefined);
    toast(t(`rev.toast.${d}`), d === 'approved' ? 'good' : 'info');
    onClose();
  };
  const canDecide = ret.status === 'submitted';
  return (
    <Drawer onClose={onClose}
      title={<span className="flex flex-wrap items-center gap-2.5">{ret.ref} <SectorBadge sector={ret.sector} /></span>}
      sub={<>{tp && <Link to={`/gov/taxpayers/${tp.id}`} className="link" onClick={onClose}>{tp.name}</Link>} — {period(ret.period)}</>}
      footer={canDecide ? (
        mode ? (
          <><Button variant="ghost" onClick={() => setMode(null)}>{t('c.cancel')}</Button><Button variant={mode === 'rejected' ? 'danger' : 'primary'} disabled={note.trim().length < 8} onClick={() => decide(mode)}>{t(mode === 'rejected' ? 'rev.confirmReject' : 'rev.confirmAmend')}</Button></>
        ) : (
          <>
            <Button variant="ghost" icon={XCircle} onClick={() => setMode('rejected')}>{t('rev.reject')}</Button>
            <Button variant="secondary" icon={CornerUpLeft} onClick={() => setMode('amend_requested')}>{t('rev.requestAmend')}</Button>
            <Button icon={CheckCircle2} onClick={() => decide('approved')}>{t('rev.approve')}</Button>
          </>
        )
      ) : undefined}>
      {change !== null && Math.abs(change) > 0.3 && (
        <Callout tone="warn" title={t('rev.variance.title')}>{t('rev.variance.text', { pct: pct(Math.abs(change)), dir: t(change > 0 ? 'file.higher' : 'file.lower'), period: period(prev!.period) })}</Callout>
      )}
      {mode && (
        <div className="rounded-lg border border-line bg-surface p-4">
          <Field label={t(mode === 'rejected' ? 'rev.rejectReason' : 'rev.amendReason')} hint={t('rev.noteHint')}>
            <textarea className="field min-h-[96px]" autoFocus value={note} onChange={(e) => setNote(e.target.value)} />
          </Field>
        </div>
      )}
      <ReturnView ret={ret} stack />
    </Drawer>
  );
}

const TEMPLATES: Record<string, NoticeType> = { reminder: 'reminder', penalty: 'penalty', info: 'info' };
/** Compose a notice to one or many taxpayers. */
export function NoticeModal({ taxpayerIds, title, onClose }: { taxpayerIds: string[]; title?: string; onClose: () => void }) {
  const { t } = useI18n();
  const send = useStore((s) => s.sendNotice);
  const [type, setType] = useState<NoticeType>('reminder');
  const [subject, setSubject] = useState(t('ncomp.tpl.reminder.s'));
  const [body, setBody] = useState(t('ncomp.tpl.reminder.b'));
  const pick = (k: string) => {
    setType(TEMPLATES[k]);
    setSubject(t(`ncomp.tpl.${k}.s`));
    setBody(t(`ncomp.tpl.${k}.b`));
  };
  return (
    <Modal wide title={title ?? t('ncomp.title')} onClose={onClose}
      footer={<><Button variant="ghost" onClick={onClose}>{t('c.cancel')}</Button><Button disabled={!subject.trim() || !body.trim() || !taxpayerIds.length} onClick={() => { send({ taxpayerIds, type, subject: subject.trim(), body: body.trim() }); toast(t('ncomp.sent', { n: taxpayerIds.length })); onClose(); }}>{t('ncomp.send', { n: taxpayerIds.length })}</Button></>}>
      <div className="space-y-4">
        <div>
          <p className="mb-1.5 text-[13px] font-semibold">{t('ncomp.template')}</p>
          <div className="flex flex-wrap gap-2">
            {Object.keys(TEMPLATES).map((k) => <Button key={k} size="sm" variant={type === TEMPLATES[k] ? 'subtle' : 'secondary'} onClick={() => pick(k)}>{t(`ntype.${TEMPLATES[k]}`)}</Button>)}
          </div>
        </div>
        <Field label={t('sup.subject')}><input className="field" value={subject} onChange={(e) => setSubject(e.target.value)} /></Field>
        <Field label={t('sup.message')}><textarea className="field min-h-[150px]" value={body} onChange={(e) => setBody(e.target.value)} /></Field>
        <p className="text-[13px] text-muted"><Badge tone="brand">{taxpayerIds.length}</Badge> {t('ncomp.recipients')}</p>
      </div>
    </Modal>
  );
}

export function AuditModal({ taxpayerId, onClose }: { taxpayerId?: string; onClose: () => void }) {
  const { t } = useI18n();
  const open = useStore((s) => s.openAudit);
  const taxpayers = useStore((s) => s.taxpayers);
  const officers = useStore((s) => s.officers);
  const auditors = officers.filter((o) => o.active && (o.role === 'auditor' || o.role === 'admin'));
  const [f, setF] = useState({ taxpayerId: taxpayerId ?? taxpayers.find((x) => x.status === 'active')!.id, officerId: auditors[0]?.id ?? officers[0].id, reason: '' });
  return (
    <Modal title={t('aud.open')} onClose={onClose}
      footer={<><Button variant="ghost" onClick={onClose}>{t('c.cancel')}</Button><Button disabled={f.reason.trim().length < 8} onClick={() => { open(f); toast(t('aud.opened')); onClose(); }}>{t('aud.open')}</Button></>}>
      <div className="space-y-4">
        <Field label={t('c.taxpayer')}>
          <select className="field" disabled={!!taxpayerId} value={f.taxpayerId} onChange={(e) => setF({ ...f, taxpayerId: e.target.value })}>
            {taxpayers.filter((x) => x.status === 'active' || x.status === 'suspended').map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
          </select>
        </Field>
        <Field label={t('aud.officer')}>
          <select className="field" value={f.officerId} onChange={(e) => setF({ ...f, officerId: e.target.value })}>{auditors.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}</select>
        </Field>
        <Field label={t('aud.reason')} hint={t('aud.reasonHint')}><textarea className="field min-h-[110px]" value={f.reason} onChange={(e) => setF({ ...f, reason: e.target.value })} /></Field>
      </div>
    </Modal>
  );
}
