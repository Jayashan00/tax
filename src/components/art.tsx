// Interface pieces used on the public pages: floating icon tiles and the two
// product mock-ups. Photographs come from <Photo> (see Photo.tsx).
import type { CSSProperties } from 'react';
import { Building2, Heart, KeyRound, Megaphone, MessageCircle, Play, ShoppingBag } from 'lucide-react';
import { useI18n } from '@/i18n';
import { rateCard } from '@/lib/tax';
import { useStore } from '@/store/store';
import { CountUp } from './motion';
import { Photo } from './Photo';
import { Slip, SlipRow, SlipRule } from './Slip';
import { Stamp, cx } from './ui';
import type { Icon } from './ui';

const v = (vars: Record<string, string>) => vars as CSSProperties;

/* ------------------------------------------------------------------ Stickers */
const STICKER = { cream: 'bg-[#fff6e6] text-[#2b1f6b]', orange: 'bg-[#f2871c] text-[#2a1500]', violet: 'bg-[#6d52ea] text-white', teal: 'bg-[#2fc4b2] text-[#063b35]' };
export function Sticker({ icon: I, on = true, tone = 'cream', r = 0, bob = 6, className }: { icon: Icon; on?: boolean; tone?: keyof typeof STICKER; r?: number; bob?: number; className?: string }) {
  return (
    <span data-on={on} aria-hidden style={v({ '--r': `${r}deg`, '--bob': `${bob}s` })}
      className={cx('sticker bob absolute flex h-12 w-12 items-center justify-center rounded-2xl shadow-[0_14px_26px_-12px_rgba(8,4,40,0.8)] sm:h-14 sm:w-14', STICKER[tone], className)}>
      <I className="h-5 w-5 sm:h-6 sm:w-6" />
    </span>
  );
}

/* ------------------------------------------------------------ Product mock-ups */
/** A viewer's phone: every charge to someone in Sri Lanka picks up its VAT. */
export function PhoneMock() {
  const { t, money } = useI18n();
  const rate = useStore((s) => s.rules.digitalVat);
  const rows: [Icon, string, number][] = [[Play, 'land.phone.sub', 1990], [Megaphone, 'land.phone.ad', 25000], [ShoppingBag, 'land.phone.sale', 3200]];
  const total = rows.reduce((s, r) => s + (r[2] * rate) / 100, 0);
  return (
    <div className="relative mx-auto w-[264px]">
      <div className="rounded-[42px] bg-[#16113a] p-2.5 shadow-[0_34px_60px_-28px_rgba(29,22,71,0.75)]">
        <div className="overflow-hidden rounded-[33px] bg-surface pb-3">
          <div className="mx-auto mt-2.5 h-1.5 w-16 rounded-full bg-line-strong" />
          <Photo name="train" width={520} className="m-3 h-36 rounded-2xl">
            <span className="absolute inset-0 bg-gradient-to-t from-black/55 to-transparent" />
            <span className="absolute inset-0 m-auto flex h-12 w-12 items-center justify-center rounded-full bg-white text-[#5b3fd6] shadow-lg"><Play className="h-5 w-5 translate-x-px fill-current" /></span>
            <span className="absolute inset-x-3 bottom-3 h-1 rounded-full bg-white/30"><span className="play-bar block h-full rounded-full bg-white" /></span>
          </Photo>
          <ul className="seq space-y-2 px-3">
            {rows.map(([I, key, amount]) => (
              <li key={key} className="flex items-center gap-2.5 rounded-xl border border-line px-2.5 py-2">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand-soft text-brand-ink"><I className="h-4 w-4" /></span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-xs font-semibold">{t(key)}</span>
                  <span className="block text-[11px] tabular-nums text-muted">{money(amount)}</span>
                </span>
                <span className="shrink-0 rounded-md bg-accent-soft px-1.5 py-0.5 text-[11px] font-bold tabular-nums text-accent-ink">+{money((amount * rate) / 100)}</span>
              </li>
            ))}
            <li className="flex items-center justify-between rounded-xl bg-brand-solid px-3 py-2.5 text-on-brand">
              <span className="text-xs font-semibold">{t('land.phone.vat')}</span>
              <span className="text-sm font-bold tabular-nums"><CountUp value={total} format={(n) => money(n)} /></span>
            </li>
          </ul>
        </div>
      </div>
      <span className="bob absolute -left-9 top-24 flex h-11 w-11 items-center justify-center rounded-full bg-[#fff6e6] text-[#dc3c3d] shadow-[0_12px_22px_-10px_rgba(29,22,71,0.6)]" style={v({ '--r': '-8deg', '--bob': '5s' })} aria-hidden><Heart className="h-5 w-5 fill-current" /></span>
      <span className="bob absolute -right-8 top-40 flex h-11 w-11 items-center justify-center rounded-full bg-[#6d52ea] text-white shadow-[0_12px_22px_-10px_rgba(29,22,71,0.6)]" style={v({ '--r': '9deg', '--bob': '6.5s' })} aria-hidden><MessageCircle className="h-5 w-5" /></span>
      <Stamp status="due" label={`VAT ${rate}%`} className="thunk absolute -left-12 bottom-24 bg-surface text-xs" />
    </div>
  );
}

/** A guest's folio: room, food and services, then the three hotel levies. */
export function FolioMock() {
  const { t, money } = useI18n();
  const rules = useStore((s) => s.rules);
  const lines: [string, number][] = [['land.folio.room', 96000], ['land.folio.dinner', 14500], ['land.folio.spa', 9000]];
  const sub = lines.reduce((s, l) => s + l[1], 0);
  const levies = rateCard('hotel', rules).map((r) => ({ ...r, amount: (sub * r.rate) / 100 }));
  const total = sub + levies.reduce((s, l) => s + l.amount, 0);
  return (
    <div className="relative mx-auto w-full max-w-[330px]">
      <Slip tight>
        <div className="mb-3 flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-accent-soft text-accent-ink"><Building2 className="h-5 w-5" /></span>
          <div className="min-w-0"><p className="text-[13px] text-muted">{t('land.folio.title')}</p><p className="truncate font-bold">Amber Coast Resort &amp; Spa</p></div>
        </div>
        <div className="seq">
          {lines.map(([k, a]) => <SlipRow key={k} label={t(k)} value={money(a)} />)}
          <SlipRule />
          {levies.map((l) => <SlipRow key={l.code} label={t(`tax.${l.code}`)} hint={`${l.rate}%`} value={money(l.amount)} />)}
          <SlipRule />
          <SlipRow strong label={t('calc.totalDue')} value={<CountUp value={total} format={(n) => money(n)} />} />
        </div>
        <div className="mt-3 flex justify-end"><Stamp status="paid" className="thunk text-xs" /></div>
      </Slip>
      <span className="bob absolute -right-4 -top-5 flex items-center gap-2 rounded-xl bg-[#f2871c] px-3 py-2 text-[13px] font-bold text-[#2a1500] shadow-[0_14px_24px_-12px_rgba(29,22,71,0.7)] sm:-right-8" style={v({ '--r': '6deg', '--bob': '6s' })} aria-hidden>
        <KeyRound className="h-4 w-4" />{t('land.folio.key')}
      </span>
    </div>
  );
}
