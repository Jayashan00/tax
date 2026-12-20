import { useMemo, useState } from 'react';
import { Building2, MonitorSmartphone } from 'lucide-react';
import { useI18n } from '@/i18n';
import { compute } from '@/lib/tax';
import { useStore } from '@/store/store';
import type { Sector } from '@/store/types';
import { ComputationRows, Slip } from './Slip';
import { Field, MoneyInput, Seg, Stamp, cx } from './ui';

/** Live estimate: change the inputs and the slip recalculates. */
export function Estimator({ initial = 'hotel', lock, className }: { initial?: Sector; lock?: boolean; className?: string }) {
  const { t, pct } = useI18n();
  const rules = useStore((s) => s.rules);
  const [sector, setSector] = useState<Sector>(initial);
  const [revenue, setRevenue] = useState(initial === 'hotel' ? 48000000 : 320000000);
  const [share, setShare] = useState(initial === 'hotel' ? 0 : 25);
  const c = useMemo(() => compute(sector, revenue, (revenue * share) / 100, 0, rules), [sector, revenue, share, rules]);
  const max = sector === 'hotel' ? 300000000 : 1500000000;
  return (
    <div className={cx('grid items-start gap-6 md:grid-cols-[1fr_minmax(0,24rem)]', className)}>
      <div className="space-y-5">
        {!lock && (
          <Seg value={sector} onChange={(v) => { setSector(v); setRevenue(v === 'hotel' ? 48000000 : 320000000); setShare(v === 'hotel' ? 0 : 25); }}
            options={[
              { value: 'hotel', label: <span className="flex items-center gap-1.5"><Building2 className="h-4 w-4" />{t('sector.hotel')}</span> },
              { value: 'digital', label: <span className="flex items-center gap-1.5"><MonitorSmartphone className="h-4 w-4" />{t('sector.digital')}</span> },
            ]} />
        )}
        <Field label={t(sector === 'hotel' ? 'est.revenueHotel' : 'est.revenueDigital')}>
          <MoneyInput value={revenue} onChange={setRevenue} />
          <input type="range" className="mt-3 w-full" min={0} max={max} step={max / 300} value={Math.min(revenue, max)} onChange={(e) => setRevenue(Math.round(Number(e.target.value) / 100000) * 100000)} aria-label={t('est.revenueSlider')} />
        </Field>
        <Field label={`${t(sector === 'hotel' ? 'est.exemptHotel' : 'est.exemptDigital')} — ${pct(share / 100)}`} hint={t(sector === 'hotel' ? 'est.exemptHotelHint' : 'est.exemptDigitalHint')}>
          <input type="range" className="w-full" min={0} max={80} value={share} onChange={(e) => setShare(Number(e.target.value))} />
        </Field>
        <p className="text-[13px] text-muted">{t('est.disclaimer')}</p>
      </div>
      <Slip>
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            <p className="text-[13px] text-muted">{t('est.slipTitle')}</p>
            <p className="font-bold">{t(`sector.${sector}`)}</p>
          </div>
          <Stamp status="due" label={t('st.estimate')} />
        </div>
        <ComputationRows c={c} sector={sector} />
        <p className="mt-3 text-xs text-faint">{t('est.effective', { pct: pct(c.gross ? c.totalDue / c.gross : 0, 1) })}</p>
      </Slip>
    </div>
  );
}
