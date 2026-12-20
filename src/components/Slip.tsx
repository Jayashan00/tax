import type { ReactNode } from 'react';
import { useI18n } from '@/i18n';
import type { Computation } from '@/lib/tax';
import type { TaxReturn } from '@/store/types';
import { cx } from './ui';

/** The perforated paper slip used for every assessment, estimate and receipt. */
export function Slip({ children, className, tight }: { children: ReactNode; className?: string; tight?: boolean }) {
  return (
    <div className={cx('print-area drop-shadow-[0_16px_22px_rgb(29_22_71/0.16)]', className)}>
      <div className={cx('slip bg-surface', tight ? 'px-5 py-6' : 'px-6 py-8 sm:px-7')}>{children}</div>
    </div>
  );
}

export function SlipRow({ label, value, strong, minus, hint }: { label: ReactNode; value: ReactNode; strong?: boolean; minus?: boolean; hint?: ReactNode }) {
  return (
    <div className={cx('flex items-baseline justify-between gap-4 py-1.5', strong ? 'text-base font-bold' : 'text-sm')}>
      <span className={cx('min-w-0', !strong && 'text-muted')}>
        {label}
        {hint && <span className="ml-1.5 text-xs text-faint">{hint}</span>}
      </span>
      <span className={cx('shrink-0 tabular-nums', !strong && 'font-semibold', minus && 'text-good-ink')}>{minus && '− '}{value}</span>
    </div>
  );
}
export const SlipRule = () => <div className="slip-rule my-2.5" />;

type Figures = Pick<Computation, 'gross' | 'exempt' | 'taxable' | 'components' | 'credits' | 'penalty' | 'interest' | 'totalDue'>;

/** The standard working shown on every slip: revenue → taxable → levies → due. */
export function ComputationRows({ c, sector, paid }: { c: Figures | TaxReturn; sector: 'digital' | 'hotel'; paid?: number }) {
  const { t, money } = useI18n();
  return (
    <div>
      <SlipRow label={t(sector === 'digital' ? 'calc.grossDigital' : 'calc.grossHotel')} value={money(c.gross, 2)} />
      {c.exempt > 0 && <SlipRow label={t(sector === 'digital' ? 'calc.b2b' : 'calc.exempt')} value={money(c.exempt, 2)} minus />}
      <SlipRow label={t('calc.taxable')} value={money(c.taxable, 2)} />
      <SlipRule />
      {c.components.map((k) => (
        <SlipRow key={k.code} label={t(`tax.${k.code}`)} hint={`${k.rate}%`} value={money(k.amount, 2)} />
      ))}
      {c.credits > 0 && <SlipRow label={t('calc.credits')} value={money(c.credits, 2)} minus />}
      {c.penalty > 0 && <SlipRow label={t('calc.penalty')} value={money(c.penalty, 2)} />}
      {c.interest > 0 && <SlipRow label={t('calc.interest')} value={money(c.interest, 2)} />}
      <SlipRule />
      <SlipRow label={t('calc.totalDue')} value={money(c.totalDue, 2)} strong />
      {paid !== undefined && paid > 0 && (
        <>
          <SlipRow label={t('calc.paid')} value={money(paid, 2)} minus />
          <SlipRow label={t('calc.balance')} value={money(Math.max(0, c.totalDue - paid), 2)} strong />
        </>
      )}
    </div>
  );
}
