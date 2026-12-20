import { Estimator } from '@/components/Estimator';
import { PageHeader, Panel } from '@/components/ui';
import { useI18n } from '@/i18n';
import { rateCard } from '@/lib/tax';
import { useMe, useStore } from '@/store/store';

export default function Calculator() {
  const { t, date } = useI18n();
  const me = useMe()!;
  const rules = useStore((s) => s.rules);
  return (
    <>
      <PageHeader title={t('nav.calculator')} sub={t('land.est.text')} />
      <Panel><Estimator initial={me.sector} /></Panel>
      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        {(['digital', 'hotel'] as const).map((s) => (
          <Panel key={s} title={t(`land.${s}.title`)} flush>
            <dl className="divide-y divide-line">
              {rateCard(s, rules).map((r) => (
                <div key={r.code} className="flex items-baseline justify-between gap-4 px-5 py-3">
                  <dt className="text-sm">{t(`tax.${r.code}`)}</dt>
                  <dd className="font-bold tabular-nums">{r.rate}%</dd>
                </div>
              ))}
              <div className="flex items-baseline justify-between gap-4 px-5 py-3"><dt className="text-sm">{t('rules.dueDay')}</dt><dd className="font-bold">{t('rules.dueDayValue', { n: rules.dueDay })}</dd></div>
              <div className="flex items-baseline justify-between gap-4 px-5 py-3"><dt className="text-sm">{t('rules.latePenalty')}</dt><dd className="font-bold tabular-nums">{rules.latePenaltyPct}%</dd></div>
              <div className="flex items-baseline justify-between gap-4 px-5 py-3"><dt className="text-sm">{t('rules.interest')}</dt><dd className="font-bold tabular-nums">{rules.interestMonthlyPct}%</dd></div>
            </dl>
          </Panel>
        ))}
      </div>
      <p className="mt-4 text-[13px] text-muted">{t('rules.updated', { date: date(rules.updatedAt), name: rules.updatedBy })}</p>
    </>
  );
}
