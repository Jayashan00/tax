import { useMemo, useState } from 'react';
import { RotateCcw, Save } from 'lucide-react';
import { LogLine } from '@/components/gov';
import { ComputationRows, Slip } from '@/components/Slip';
import { Button, Callout, Field, PageHeader, Panel } from '@/components/ui';
import { useI18n } from '@/i18n';
import { compute } from '@/lib/tax';
import { toast, useStore } from '@/store/store';
import type { Rules as RulesT } from '@/store/types';

type Key = 'digitalVat' | 'hotelVat' | 'hotelSscl' | 'hotelTdl' | 'latePenaltyPct' | 'interestMonthlyPct' | 'dueDay';

const EDITABLE: (keyof RulesT)[] = ['digitalVat', 'digitalStart', 'hotelVat', 'hotelSscl', 'hotelTdl', 'dueDay', 'latePenaltyPct', 'interestMonthlyPct'];

export default function Rules() {
  const { t, date } = useI18n();
  const rules = useStore((s) => s.rules);
  const save = useStore((s) => s.updateRules);
  const log = useStore((s) => s.log);
  const [d, setD] = useState<RulesT>(rules);
  const dirty = EDITABLE.filter((k) => d[k] !== rules[k]);
  const history = log.filter((e) => e.action === 'rules_updated').slice(0, 6);
  const hotel = useMemo(() => compute('hotel', 10000000, 0, 0, d), [d]);
  const digital = useMemo(() => compute('digital', 10000000, 0, 0, d), [d]);
  const num = (k: Key, max: number, step = 0.1) => (
    <input className="field text-right font-semibold tabular-nums" type="number" min={k === 'dueDay' ? 1 : 0} max={max} step={step} value={d[k]} onChange={(e) => setD({ ...d, [k]: Math.min(max, Math.max(0, Number(e.target.value))) })} />
  );

  return (
    <>
      <PageHeader title={t('nav.rules')} sub={t('rules.sub')}
        actions={<><Button variant="ghost" icon={RotateCcw} disabled={!dirty.length} onClick={() => setD(rules)}>{t('rules.discard')}</Button><Button icon={Save} disabled={!dirty.length} onClick={() => { save(Object.fromEntries(dirty.map((k) => [k, d[k]])) as Partial<RulesT>); toast(t('rules.saved')); }}>{t('rules.save')}</Button></>} />
      {dirty.length > 0 && <Callout tone="warn" className="mb-5" title={t('rules.unsaved', { n: dirty.length })}>{t('rules.unsavedText')}</Callout>}

      <div className="grid items-start gap-5 xl:grid-cols-[1.3fr_1fr]">
        <div className="space-y-5">
          <Panel title={t('land.digital.title')} sub={t('rules.digitalSub')}>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label={`${t('tax.VAT')} (%)`}>{num('digitalVat', 100)}</Field>
              <Field label={t('rules.digitalStart')} hint={t('rules.digitalStartHint')}><input className="field" type="month" value={d.digitalStart} onChange={(e) => setD({ ...d, digitalStart: e.target.value || d.digitalStart })} /></Field>
            </div>
          </Panel>
          <Panel title={t('land.hotel.title')} sub={t('rules.hotelSub')}>
            <div className="grid gap-4 sm:grid-cols-3">
              <Field label={`${t('tax.VAT')} (%)`}>{num('hotelVat', 100)}</Field>
              <Field label={`${t('tax.SSCL')} (%)`}>{num('hotelSscl', 100)}</Field>
              <Field label={`${t('tax.TDL')} (%)`}>{num('hotelTdl', 100)}</Field>
            </div>
          </Panel>
          <Panel title={t('rules.deadlines')}>
            <div className="grid gap-4 sm:grid-cols-3">
              <Field label={t('rules.dueDay')} hint={t('rules.dueDayHint')}>{num('dueDay', 28, 1)}</Field>
              <Field label={`${t('rules.latePenalty')} (%)`}>{num('latePenaltyPct', 100)}</Field>
              <Field label={`${t('rules.interest')} (%)`}>{num('interestMonthlyPct', 100)}</Field>
            </div>
          </Panel>
          <Panel title={t('rules.history')} sub={t('rules.updated', { date: date(rules.updatedAt), name: rules.updatedBy })}>
            {history.length ? <div className="space-y-3">{history.map((e) => <LogLine key={e.id} e={e} />)}</div> : <p className="text-sm text-muted">{t('rules.noHistory')}</p>}
          </Panel>
        </div>

        <div className="space-y-6 xl:sticky xl:top-24">
          <p className="text-sm font-semibold text-muted">{t('rules.preview')}</p>
          <Slip tight><p className="mb-2 font-bold">{t('sector.hotel')}</p><ComputationRows c={hotel} sector="hotel" /></Slip>
          <Slip tight><p className="mb-2 font-bold">{t('sector.digital')}</p><ComputationRows c={digital} sector="digital" /></Slip>
        </div>
      </div>
    </>
  );
}
