import { useState } from 'react';
import { Building2, MonitorSmartphone, Send } from 'lucide-react';
import { useI18n } from '@/i18n';
import { payStatusOf } from '@/lib/hooks';
import { dueDate, filedLate, isFiled, isOverdue, occupancy } from '@/lib/tax';
import { useStore } from '@/store/store';
import type { Sector, TaxReturn, Ticket } from '@/store/types';
import { ComputationRows, Slip } from './Slip';
import { Avatar, Badge, Button, Callout, KeyVal, Panel, Seg, Stamp, StatusBadge, Timeline, cx, statusTone } from './ui';

export function SectorBadge({ sector }: { sector: Sector }) {
  const { t } = useI18n();
  return <Badge tone={sector === 'digital' ? 'brand' : 'accent'} icon={sector === 'digital' ? MonitorSmartphone : Building2}>{t(`sector.${sector}`)}</Badge>;
}

/** Full read-only view of one return: figures, working, and its history. */
export function ReturnView({ ret, stack }: { ret: TaxReturn; stack?: boolean }) {
  const i18n = useI18n();
  const { t, money, period, date, pct, num, note } = i18n;
  const rules = useStore((s) => s.rules);
  const assets = useStore((s) => s.assets);
  const overdue = isOverdue(ret, rules);
  const pay = payStatusOf(ret, overdue);
  const occ = occupancy(ret);
  const stampStatus = ret.status === 'approved' && pay === 'paid' ? 'settled' : ret.status === 'approved' && overdue ? 'overdue' : ret.status;
  const props = ret.sector === 'hotel' ? [...new Set(ret.lines.map((l) => l.assetId!))] : [];

  return (
    <div className={cx('grid gap-5', !stack && 'xl:grid-cols-[1fr_22rem]')}>
      <div className="space-y-5">
        {ret.reviewNote && (ret.status === 'amend_requested' || ret.status === 'rejected') && (
          <Callout tone={ret.status === 'rejected' ? 'critical' : 'warn'} title={t(`ret.note.${ret.status}`)}>{note(ret.reviewNote)}</Callout>
        )}
        <Panel>
          <KeyVal cols={3} items={[
            [t('c.period'), period(ret.period)],
            [t('c.dueDate'), date(dueDate(ret.period, rules))],
            [t('ret.filedOn'), ret.submittedAt ? <>{date(ret.submittedAt)} {filedLate(ret, rules) && <Badge tone="serious">{t('st.late')}</Badge>}</> : '—'],
            [t('c.status'), <StatusBadge status={ret.status} />],
            [t('c.payment'), isFiled(ret) ? <StatusBadge status={pay} /> : '—'],
            [t('ret.version'), `v${ret.version}`],
          ]} />
        </Panel>

        <Panel title={t(ret.sector === 'digital' ? 'ret.linesDigital' : 'ret.linesHotel')} flush>
          <div className="overflow-x-auto">
            {ret.sector === 'digital' ? (
              <table className="w-full text-sm">
                <tbody>
                  {ret.lines.map((l) => (
                    <tr key={l.key} className="border-b border-line last:border-0">
                      <td className="px-5 py-2.5">{t(`stream.${l.key}`)}</td>
                      <td className="px-5 py-2.5 text-right font-semibold tabular-nums">{money(l.amount)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <table className="w-full min-w-[520px] text-sm">
                <thead>
                  <tr className="border-b border-line text-left text-[13px] text-muted">
                    <th className="px-5 py-2.5 font-semibold">{t('asset.property')}</th>
                    <th className="px-3 py-2.5 text-right font-semibold">{t('stream.rooms')}</th>
                    <th className="px-3 py-2.5 text-right font-semibold">{t('stream.fnb')}</th>
                    <th className="px-3 py-2.5 text-right font-semibold">{t('stream.other')}</th>
                    <th className="px-5 py-2.5 text-right font-semibold">{t('ret.occupancy')}</th>
                  </tr>
                </thead>
                <tbody>
                  {props.map((id) => {
                    const v = (k: string) => ret.lines.find((l) => l.assetId === id && l.key === k)?.amount ?? 0;
                    const o = ret.occ?.find((x) => x.assetId === id);
                    return (
                      <tr key={id} className="border-b border-line last:border-0">
                        <td className="px-5 py-2.5 font-semibold">{assets.find((a) => a.id === id)?.name ?? id}</td>
                        <td className="px-3 py-2.5 text-right tabular-nums">{money(v('rooms'))}</td>
                        <td className="px-3 py-2.5 text-right tabular-nums">{money(v('fnb'))}</td>
                        <td className="px-3 py-2.5 text-right tabular-nums">{money(v('other'))}</td>
                        <td className="px-5 py-2.5 text-right tabular-nums">{o && o.available ? <>{pct(o.nights / o.available)} <span className="text-faint">({num(o.nights)})</span></> : '—'}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
          {occ !== null && <p className="border-t border-line px-5 py-2.5 text-[13px] text-muted">{t('ret.occupancyAll', { pct: pct(occ) })}</p>}
        </Panel>

        {ret.history.length > 0 && (
          <Panel title={t('ret.history')}>
            <Timeline items={ret.history.map((h) => ({ at: h.at, title: `${t(`hist.${h.action}`)} — ${h.by}`, text: note(h.note), tone: statusTone(h.action === 'resubmitted' ? 'submitted' : h.action) }))} />
          </Panel>
        )}
      </div>

      <div>
        <Slip>
          <div className="mb-4 flex items-start justify-between gap-3">
            <div>
              <p className="text-[13px] text-muted">{t('ret.assessment')}</p>
              <p className="font-bold tabular-nums">{ret.ref}</p>
            </div>
            {isFiled(ret) && <Stamp status={stampStatus} />}
          </div>
          <ComputationRows c={ret} sector={ret.sector} paid={ret.paid} />
        </Slip>
      </div>
    </div>
  );
}

/** Conversation on a support ticket, shared by both sides. */
export function TicketThread({ ticket }: { ticket: Ticket }) {
  const { t, dateTime } = useI18n();
  const reply = useStore((s) => s.replyTicket);
  const setStatus = useStore((s) => s.setTicketStatus);
  const isOfficer = useStore((s) => s.session?.role === 'officer');
  const [text, setText] = useState('');
  const mine = isOfficer ? 'officer' : 'taxpayer';
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge status={ticket.status} />
          <Badge>{t(`tcat.${ticket.category}`)}</Badge>
          <span className="text-[13px] text-muted">{ticket.ref}</span>
        </div>
        {isOfficer && (
          <Seg value={ticket.status} onChange={(v) => setStatus(ticket.id, v)} options={(['open', 'in_progress', 'resolved'] as const).map((s) => ({ value: s, label: t(`st.${s}`) }))} />
        )}
      </div>
      <ul className="space-y-3">
        {ticket.messages.map((m, i) => (
          <li key={i} className={cx('flex gap-3', m.by === mine && 'flex-row-reverse')}>
            <Avatar name={m.name} className="h-8 w-8" />
            <div className={cx('max-w-[85%] rounded-lg px-3.5 py-2.5 text-sm', m.by === mine ? 'bg-brand-soft text-brand-ink' : 'border border-line bg-surface')}>
              <p className="mb-0.5 text-xs font-bold">{m.name} <span className="font-normal opacity-70">{dateTime(m.at)}</span></p>
              <p className="whitespace-pre-wrap">{m.text}</p>
            </div>
          </li>
        ))}
      </ul>
      {ticket.status === 'resolved' && !isOfficer ? (
        <p className="text-sm text-muted">{t('sup.resolvedHint')}</p>
      ) : null}
      <form className="flex items-end gap-2" onSubmit={(e) => { e.preventDefault(); if (text.trim()) { reply(ticket.id, text.trim()); setText(''); } }}>
        <textarea className="field min-h-[72px] flex-1" value={text} onChange={(e) => setText(e.target.value)} placeholder={t('sup.replyPlaceholder')} />
        <Button type="submit" icon={Send} disabled={!text.trim()}>{t('sup.send')}</Button>
      </form>
    </div>
  );
}
