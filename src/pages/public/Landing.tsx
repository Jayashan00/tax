import { useEffect, useMemo, useState } from 'react';
import type { CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity, BadgeCheck, BedDouble, BellRing, Building2, Cloud, ConciergeBell, FileCheck2, FileSpreadsheet, Gamepad2, Gem, House, IdCard, KeyRound, Landmark,
  Megaphone, MessageCircle, MonitorSmartphone, Palmtree, Plane, Play, QrCode, ScanSearch, ShieldAlert, ShoppingBag, SlidersHorizontal, Utensils, Waves,
} from 'lucide-react';
import { FolioMock, PhoneMock, Sticker } from '@/components/art';
import { TrendChart, useSectorSeries } from '@/components/charts';
import { Estimator } from '@/components/Estimator';
import { CountUp, Marquee, Reveal, useCycle, useScrollProgress } from '@/components/motion';
import { Photo, PhotoCredits } from '@/components/Photo';
import type { PhotoKey } from '@/components/Photo';
import { BrandMark, PublicBar, useDemoSwitch } from '@/components/Shell';
import { Slip, SlipRow, SlipRule } from '@/components/Slip';
import { Button, Stamp, StatBand, cx } from '@/components/ui';
import type { Icon } from '@/components/ui';
import { LANGS, translate, useI18n } from '@/i18n';
import { useGov } from '@/lib/analytics';
import { DIGITAL_TYPES, HOTEL_TYPES } from '@/lib/ref';
import { compute, rateCard } from '@/lib/tax';
import { DEMO } from '@/store/seed';
import { useStore } from '@/store/store';
import type { Sector } from '@/store/types';

const TYPE_ICON: Record<string, Icon> = {
  social: MessageCircle, streaming: Play, ads: Megaphone, cloud: Cloud, marketplace: ShoppingBag, apps: Gamepad2, travel: Plane,
  hotel: Building2, resort: Palmtree, boutique: Gem, villa: House, guesthouse: BedDouble,
};
const HERO = '#171142';
type Who = 'hotel' | 'digital' | 'officer';
const WHO_PHOTO: Record<Who, PhotoKey> = { hotel: 'bell', digital: 'watching', officer: 'charts' };
const WHO_ICON: Record<Who, Icon> = { hotel: Building2, digital: MonitorSmartphone, officer: Landmark };
const STAGE_PHOTO: Record<Sector, PhotoKey> = { digital: 'creator', hotel: 'poolSunset' };

/* ------------------------------------------------------------------------ Hero */
function Stage() {
  const { t, money } = useI18n();
  const rules = useStore((s) => s.rules);
  const [active, setActive] = useState<Sector>('digital');
  const [held, setHeld] = useState(false);
  const [hover, setHover] = useState(false);
  const [lap, setLap] = useState(0);
  const [rev, setRev] = useState({ digital: 260000000, hotel: 42000000 });
  // The scene changes by itself until the visitor takes over.
  useEffect(() => {
    if (held || hover || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const id = setTimeout(() => setActive((a) => (a === 'digital' ? 'hotel' : 'digital')), 8000);
    return () => clearTimeout(id);
  }, [active, held, hover, lap]);
  const c = useMemo(() => compute(active, rev[active], 0, 0, rules), [active, rev, rules]);
  const max = active === 'hotel' ? 200000000 : 900000000;
  const d = active === 'digital';
  const pick = (s: Sector) => { setActive(s); setHeld(true); };

  return (
    <div className="stage relative mx-auto w-full max-w-[600px] lg:max-w-none" onMouseEnter={() => setHover(true)} onMouseLeave={() => { setHover(false); setLap((n) => n + 1); }}>
      <div className="relative aspect-[5/4] overflow-hidden rounded-[30px] shadow-[0_44px_90px_-34px_rgba(0,0,0,0.85)] ring-1 ring-white/15">
        <Photo name={STAGE_PHOTO[d ? 'hotel' : 'digital']} width={1100} eager className="!absolute inset-0" />
        <div key={active} className="scene-in absolute inset-0" style={{ '--ox': d ? '24%' : '72%' } as CSSProperties}>
          <Photo name={STAGE_PHOTO[active]} width={1100} eager zoom className="h-full w-full">
            <span className="absolute inset-0 bg-gradient-to-t from-[#171142]/75 via-transparent to-[#171142]/20" />
          </Photo>
        </div>
        <p key={`cap-${active}`} className="swap-in absolute bottom-4 right-4 rounded-full bg-black/45 px-3 py-1 text-[13px] font-semibold text-white backdrop-blur-sm">{t(`land.stage.${active}`)}</p>
      </div>

      <Sticker icon={Play} on={d} r={-8} className="-left-4 top-[16%] sm:-left-6" />
      <Sticker icon={Cloud} on={d} r={-5} bob={8} className="-top-6 left-[26%]" />
      <Sticker icon={MessageCircle} tone="violet" on={d} r={7} bob={7} className="-top-5 right-[16%]" />
      <Sticker icon={Megaphone} tone="orange" on={d} r={10} bob={5} className="-right-4 top-[30%] sm:-right-6" />
      <Sticker icon={Gamepad2} tone="teal" on={d} r={6} bob={6.5} className="-right-3 bottom-[24%] sm:-right-5" />
      <Sticker icon={BedDouble} on={!d} r={-8} className="-left-4 top-[16%] sm:-left-6" />
      <Sticker icon={ConciergeBell} on={!d} r={-5} bob={8} className="-top-6 left-[26%]" />
      <Sticker icon={Utensils} tone="violet" on={!d} r={7} bob={7} className="-top-5 right-[16%]" />
      <Sticker icon={KeyRound} tone="orange" on={!d} r={10} bob={5} className="-right-4 top-[30%] sm:-right-6" />
      <Sticker icon={Waves} tone="teal" on={!d} r={6} bob={6.5} className="-right-3 bottom-[24%] sm:-right-5" />

      <div className="relative z-10 mx-auto -mt-16 w-[18.5rem] -rotate-2 text-ink sm:absolute sm:-bottom-14 sm:-left-8 sm:mt-0 lg:-left-12">
        <Slip tight>
          <div className="mb-2 flex items-start justify-between gap-3">
            <p key={`n-${active}`} className="swap-in font-bold">{t(`sector.${active}`)}</p>
            <Stamp status="due" label={t('st.estimate')} className="text-[11px]" />
          </div>
          <label className="block">
            <span className="flex items-baseline justify-between gap-3 text-[13px] text-muted">{t('est.revenueSlider')}<b className="tabular-nums text-ink">{money(rev[active])}</b></span>
            <input type="range" className="mt-1.5 block w-full" aria-label={t('land.slip.drag')} min={max / 100} max={max} step={max / 200} value={rev[active]}
              onChange={(e) => { setHeld(true); setRev({ ...rev, [active]: Math.round(Number(e.target.value) / 100000) * 100000 }); }} />
          </label>
          <div key={`r-${active}`} className="swap-in mt-1">
            {c.components.map((k) => <SlipRow key={k.code} label={`${k.code} ${k.rate}%`} value={money(k.amount)} />)}
            <SlipRule />
            <SlipRow strong label={t('calc.totalDue')} value={money(c.totalDue)} />
          </div>
        </Slip>
      </div>

      <div role="tablist" className="mt-6 flex justify-center gap-2 sm:justify-end">
        {(['digital', 'hotel'] as const).map((s) => (
          <button key={s} role="tab" type="button" aria-selected={active === s} onClick={() => pick(s)}
            className={cx('relative flex items-center gap-2 overflow-hidden rounded-full px-4 py-2 text-sm font-semibold transition', active === s ? 'bg-white text-[#1d1647]' : 'bg-white/10 text-white hover:bg-white/20')}>
            {s === 'digital' ? <MonitorSmartphone className="h-4 w-4" /> : <Building2 className="h-4 w-4" />}
            {t(`sector.${s}`)}
            {active === s && !held && <span key={`${s}-${lap}`} className="tab-fill absolute inset-x-0 bottom-0 h-[3px] bg-[#f2871c]" />}
          </button>
        ))}
      </div>
    </div>
  );
}

function Hero() {
  const { t, lang } = useI18n();
  const setLang = useStore((s) => s.setLang);
  const go = useDemoSwitch();
  return (
    <section className="relative -mt-16 overflow-hidden pt-16 text-white" style={{ background: HERO }}>
      <div className="hero-rule absolute inset-0" aria-hidden />
      <div className="pointer-events-none absolute -right-40 -top-10 h-[540px] w-[540px] rounded-full bg-[#f2871c] opacity-[0.14] blur-[120px]" aria-hidden />
      <div className="pointer-events-none absolute -left-52 bottom-0 h-[420px] w-[420px] rounded-full bg-[#6d52ea] opacity-25 blur-[120px]" aria-hidden />
      <div className="relative mx-auto grid max-w-[1240px] items-center gap-x-14 gap-y-14 px-4 pb-24 pt-12 sm:px-6 lg:grid-cols-[1fr_1.02fr] lg:pb-32 lg:pt-16">
        <div>
          <h1 lang={lang} className="display hero-title text-[2.5rem] font-extrabold leading-[1.06] text-white sm:text-6xl">{t('land.hero')}</h1>
          <div className="mt-5 space-y-1 border-l-[3px] border-[#f2871c] pl-4">
            {LANGS.filter((l) => l.code !== lang).map((l) => (
              <button key={l.code} type="button" lang={l.code} onClick={() => setLang(l.code)} className="block text-left text-lg font-bold leading-snug text-[#9d92d6] transition hover:text-white sm:text-xl">
                {translate(l.code, 'land.hero')}
              </button>
            ))}
          </div>
          <p className="mt-7 max-w-[54ch] text-lg text-[#cfc8f5]">{t('land.sub')}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link to="/login" className="max-w-full"><Button size="lg" variant="accent" className="h-auto min-h-12 max-w-full whitespace-normal py-2.5 text-left">{t('land.cta.file')}</Button></Link>
            <Button size="lg" variant="ghost" icon={Landmark} onClick={() => go('officer')} className="h-auto min-h-12 max-w-full whitespace-normal border border-white/30 bg-white/5 py-2.5 text-left text-white hover:bg-white/15 hover:text-white">{t('land.cta.console')}</Button>
          </div>
        </div>
        <Stage />
      </div>
      {/* the hero ends in a perforated edge, like the slips */}
      <div className="absolute inset-x-0 bottom-0 h-3" aria-hidden style={{ background: 'radial-gradient(circle at 8px 12px, rgb(var(--bg)) 6px, transparent 6.6px) 0 0 / 16px 12px repeat-x' }} />
    </section>
  );
}

/* -------------------------------------------------------------------- Sections */
function Personas() {
  const { t } = useI18n();
  const go = useDemoSwitch();
  const taxpayers = useStore((s) => s.taxpayers);
  const officers = useStore((s) => s.officers);
  const name = (who: Who) => (who === 'officer' ? officers.find((o) => o.id === DEMO.officer)?.name : taxpayers.find((x) => x.id === DEMO[who])?.contactName) ?? '';
  return (
    <section className="mx-auto max-w-[1240px] px-4 pb-4 pt-20 sm:px-6">
      <Reveal><h2 className="display max-w-[22ch] text-3xl sm:text-4xl">{t('land.try.title')}</h2></Reveal>
      <div className="mt-9 grid gap-5 md:grid-cols-3">
        {(['hotel', 'digital', 'officer'] as Who[]).map((who, i) => (
          <Reveal key={who} delay={i * 120} className="h-full">
            <button type="button" onClick={() => go(who)} className="tilt group flex h-full w-full flex-col overflow-hidden rounded-2xl border border-line bg-surface text-left hover:border-brand hover:shadow-pop">
              <span className="relative block h-48 overflow-hidden">
                <Photo name={WHO_PHOTO[who]} width={760} className="h-full w-full transition-transform duration-700 group-hover:scale-[1.07]" />
                <span className="absolute left-4 top-4 flex h-10 w-10 items-center justify-center rounded-lg bg-[#fff6e6] text-[#2b1f6b] shadow-lg">{(() => { const I = WHO_ICON[who]; return <I className="h-5 w-5" />; })()}</span>
              </span>
              <span className="flex flex-1 flex-col p-5">
                <span className="text-[13px] font-semibold text-muted">{name(who)} — {t(`guide.role.${who}`)}</span>
                <span className="mt-1 text-lg font-bold leading-snug">{t(`land.demo.${who}.t`)}</span>
                <span className="mt-1 flex-1 text-sm text-muted">{t(`land.demo.${who}.d`)}</span>
                <span className="mt-4 inline-flex h-10 items-center justify-center rounded-md bg-brand-soft px-4 text-sm font-semibold text-brand-ink transition group-hover:bg-brand-solid group-hover:text-on-brand">{t('land.try.open')}</span>
              </span>
            </button>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

function Tile({ k, kind }: { k: string; kind: 'dtype' | 'htype' }) {
  const { t } = useI18n();
  const I = TYPE_ICON[k];
  return (
    <span className="flex shrink-0 items-center gap-3 whitespace-nowrap rounded-full border border-line bg-bg py-2 pl-2 pr-5 text-sm font-semibold">
      <span className={cx('flex h-9 w-9 items-center justify-center rounded-full', kind === 'dtype' ? 'bg-brand-soft text-brand-ink' : 'bg-accent-soft text-accent-ink')}><I className="h-[18px] w-[18px]" /></span>
      {t(`${kind}.${k}`)}
    </span>
  );
}

function Services() {
  const { t } = useI18n();
  return (
    <section className="mt-16 border-y border-line bg-surface py-10">
      <p className="mx-auto mb-6 max-w-[1240px] px-4 text-lg font-bold sm:px-6">{t('land.marquee.title')}</p>
      <Marquee duration={54}>{[...DIGITAL_TYPES, ...DIGITAL_TYPES].map((k, i) => <Tile key={i} k={k} kind="dtype" />)}</Marquee>
      <Marquee reverse duration={48} className="mt-3">{[...HOTEL_TYPES, ...HOTEL_TYPES, ...HOTEL_TYPES].map((k, i) => <Tile key={i} k={k} kind="htype" />)}</Marquee>
    </section>
  );
}

function SectorCopy({ s }: { s: Sector }) {
  const { t } = useI18n();
  const rules = useStore((x) => x.rules);
  const I = s === 'digital' ? MonitorSmartphone : Building2;
  return (
    <div>
      <span className={cx('inline-flex h-12 w-12 items-center justify-center rounded-xl', s === 'digital' ? 'bg-brand-soft text-brand-ink' : 'bg-accent-soft text-accent-ink')}><I className="h-6 w-6" /></span>
      <h3 className="display mt-5 text-3xl">{t(`land.${s}.title`)}</h3>
      <p className="mt-3 max-w-[56ch] text-muted">{t(`land.${s}.text`)}</p>
      <dl className="mt-6 max-w-md divide-y divide-line border-y border-line">
        {rateCard(s, rules).map((r) => (
          <div key={r.code} className="flex items-baseline justify-between gap-4 py-2.5">
            <dt className="text-sm">{t(`tax.${r.code}`)}</dt>
            <dd className="text-xl font-bold tabular-nums">{r.rate}%</dd>
          </div>
        ))}
      </dl>
      <p className="mt-4 max-w-[56ch] text-sm font-semibold">{t(s === 'digital' ? 'land.phone.caption' : 'land.folio.caption')}</p>
      <p className="mt-1.5 text-[13px] text-muted">{t('land.ratesNote')}</p>
    </div>
  );
}

function Sectors() {
  const { t } = useI18n();
  const dots = { backgroundImage: 'radial-gradient(rgb(var(--brand) / 0.22) 1.2px, transparent 1.4px)', backgroundSize: '18px 18px' };
  return (
    <section className="mx-auto max-w-[1240px] px-4 py-24 sm:px-6">
      <Reveal><h2 className="display max-w-[20ch] text-3xl sm:text-4xl">{t('land.sectors.title')}</h2></Reveal>
      <div className="mt-14 grid items-center gap-12 lg:grid-cols-2">
        <Reveal kind="left" className="relative overflow-hidden rounded-[32px] bg-brand-soft px-6 py-12 sm:py-14">
          <div className="absolute inset-0" style={dots} aria-hidden />
          <Photo name="phoneVideo" width={640} className="!absolute left-6 top-6 hidden h-40 w-56 -rotate-3 rounded-2xl shadow-[0_18px_34px_-16px_rgba(29,22,71,0.6)] ring-4 ring-surface sm:block" />
          <div className="relative"><PhoneMock /></div>
        </Reveal>
        <Reveal kind="right"><SectorCopy s="digital" /></Reveal>
      </div>
      <div className="mt-24 grid items-center gap-12 lg:grid-cols-2">
        <Reveal kind="left" className="lg:order-2">
          <div className="relative rounded-[32px] bg-accent-soft px-6 pb-12 pt-24 sm:pt-28">
            <Photo name="beachAerial" width={720} className="!absolute left-6 top-6 h-36 w-52 -rotate-3 rounded-2xl shadow-[0_18px_34px_-16px_rgba(29,22,71,0.6)] ring-4 ring-surface sm:h-44 sm:w-64" />
            <div className="relative"><FolioMock /></div>
          </div>
        </Reveal>
        <Reveal kind="right" className="lg:order-1"><SectorCopy s="hotel" /></Reveal>
      </div>
    </section>
  );
}

function How() {
  const { t } = useI18n();
  const [ref, p] = useScrollProgress<HTMLDivElement>();
  const steps: Icon[] = [IdCard, FileSpreadsheet, QrCode, BadgeCheck];
  return (
    <section className="border-y border-line bg-surface">
      <div ref={ref} className="mx-auto max-w-[1240px] px-4 py-20 sm:px-6">
        <Reveal><h2 className="display text-3xl sm:text-4xl">{t('land.how.title')}</h2></Reveal>
        <div className="relative mt-14">
          <div className="absolute inset-x-0 top-8 hidden h-0.5 bg-line lg:block" aria-hidden><div className="h-full origin-left bg-brand transition-transform duration-200" style={{ transform: `scaleX(${p})` }} /></div>
          <ol className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
            {steps.map((I, i) => {
              const on = p > (i + 0.3) / 4.6;
              return (
                <li key={i}>
                  <span className={cx('relative flex h-16 w-16 items-center justify-center rounded-full border-2 transition-all duration-500', on ? 'border-brand bg-brand-solid text-on-brand' : 'scale-90 border-line-strong bg-surface text-faint')}>
                    <I className="h-7 w-7" />
                    <span className={cx('absolute -right-1.5 -top-1.5 flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold tabular-nums transition-colors duration-500', on ? 'bg-accent text-[#2a1500]' : 'bg-surface-2 text-muted')}>{i + 1}</span>
                  </span>
                  <h3 className={cx('mt-5 text-lg transition-opacity duration-500', !on && 'opacity-60')}>{t(`land.how.${i + 1}.t`)}</h3>
                  <p className="mt-1.5 text-sm text-muted">{t(`land.how.${i + 1}.d`)}</p>
                </li>
              );
            })}
          </ol>
        </div>
      </div>
    </section>
  );
}

function Authority() {
  const { t, short, axis, periodShort, pct, num } = useI18n();
  const go = useDemoSwitch();
  const gov = useGov();
  const series = useSectorSeries();
  const features: [Icon, string][] = [[Activity, 'f1'], [ShieldAlert, 'f2'], [FileCheck2, 'f3'], [ScanSearch, 'f4'], [BellRing, 'f5'], [SlidersHorizontal, 'f6']];
  return (
    <section className="relative overflow-hidden text-white" style={{ background: HERO }}>
      <div className="hero-rule absolute inset-0" aria-hidden />
      <div className="relative mx-auto grid max-w-[1240px] items-center gap-14 px-4 py-24 sm:px-6 lg:grid-cols-[1fr_1.25fr]">
        <Reveal kind="left">
          <h2 className="display text-3xl text-white sm:text-4xl">{t('land.gov.title')}</h2>
          <p className="mt-4 text-[#cfc8f5]">{t('land.gov.text')}</p>
          <ul className="seq mt-7 space-y-4">
            {features.map(([I, k]) => (
              <li key={k} className="flex gap-3">
                <I className="mt-0.5 h-5 w-5 shrink-0 text-[#f2871c]" />
                <span className="text-sm"><b className="font-bold">{t(`land.gov.${k}.t`)}</b> <span className="text-[#b8b0e6]">{t(`land.gov.${k}.d`)}</span></span>
              </li>
            ))}
          </ul>
          <Button className="mt-8" variant="accent" icon={Landmark} onClick={() => go('officer')}>{t('land.cta.console')}</Button>
        </Reveal>
        <Reveal kind="right" className="relative">
          <figure className="rounded-2xl bg-bg p-2.5 text-ink shadow-[0_44px_90px_-34px_rgba(0,0,0,0.85)] ring-1 ring-white/10 sm:p-3.5">
            <div className="mb-2.5 flex items-center gap-1.5 px-1" aria-hidden>
              <span className="h-2.5 w-2.5 rounded-full bg-critical" /><span className="h-2.5 w-2.5 rounded-full bg-warn" /><span className="h-2.5 w-2.5 rounded-full bg-good" />
              <span className="ml-3 flex-1 truncate rounded-md bg-surface-2 px-3 py-1 text-xs text-muted">{t('shell.authority')} / {t('nav.monitoring')}</span>
            </div>
            <StatBand cols={3} items={[
              { label: t('gov.kpi.collected12'), value: <CountUp value={gov.collected12} format={short} /> },
              { label: t('gov.kpi.compliance'), value: <CountUp value={gov.current?.rate ?? 0} format={(n) => pct(n)} /> },
              { label: t('gov.kpi.active'), value: <CountUp value={gov.active.length} format={(n) => num(Math.round(n))} /> },
            ]} />
            <div className="mt-2.5 rounded-lg border border-line bg-surface p-4">
              <TrendChart kind="stack" height={230} series={series} fmt={short} axisFmt={axis} data={gov.monthly.map((m) => ({ label: periodShort(m.period), digital: m.digital, hotel: m.hotel }))} />
            </div>
            <figcaption className="mt-2.5 px-1 text-right text-[13px] text-muted">{t('land.gov.caption')}</figcaption>
          </figure>
          <div className="absolute -bottom-16 -left-4 z-10 hidden items-end gap-2 sm:flex lg:-left-12">
            <Photo name="tablet" width={320} className="h-28 w-28 rounded-2xl shadow-[0_16px_26px_-8px_rgba(0,0,0,0.6)] ring-4 ring-[#171142]" />
            <span className="bob mb-10 rounded-xl rounded-bl-sm bg-[#fff6e6] px-3 py-2 text-[13px] font-bold text-[#2b1f6b] shadow-lg" style={{ '--bob': '5s' } as CSSProperties}>{t('land.gov.badge', { n: gov.awaiting.length })}</span>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

function Tongues() {
  const { t, lang } = useI18n();
  const setLang = useStore((s) => s.setLang);
  const words: [string, string][] = [['si', 'ආයුබෝවන්'], ['ta', 'வணக்கம்'], ['en', 'Welcome']];
  const [i] = useCycle(words.length, 2400);
  return (
    <section className="mx-auto grid max-w-[1240px] items-center gap-12 px-4 py-24 sm:px-6 lg:grid-cols-2">
      <Reveal kind="zoom" className="relative flex h-60 items-center justify-center overflow-hidden rounded-[32px] bg-brand-solid text-on-brand">
        <Photo name="sigiriya" width={1000} className="!absolute inset-0" />
        <div className="absolute inset-0 bg-[#4a2fbd]/80" aria-hidden />
        <span key={i} lang={words[i][0]} className="word-in relative text-5xl font-extrabold sm:text-7xl">{words[i][1]}</span>
        <span className="absolute bottom-5 flex gap-1.5" aria-hidden>{words.map((_, k) => <span key={k} className={cx('h-1.5 rounded-full bg-white transition-all duration-500', k === i ? 'w-6' : 'w-1.5 opacity-40')} />)}</span>
      </Reveal>
      <Reveal kind="right">
        <h2 className="display text-3xl sm:text-4xl">{t('land.lang.title')}</h2>
        <p className="mt-4 max-w-[56ch] text-muted">{t('land.faq.a5')}</p>
        <div className="mt-6 flex flex-wrap gap-3">
          {LANGS.map((l) => (
            <button key={l.code} type="button" lang={l.code} aria-pressed={lang === l.code} onClick={() => setLang(l.code)}
              className={cx('rounded-xl border-2 px-5 py-3 text-lg font-bold transition', lang === l.code ? 'border-brand bg-brand-soft text-brand-ink' : 'border-line hover:border-line-strong')}>
              {l.label}
            </button>
          ))}
        </div>
      </Reveal>
    </section>
  );
}

export default function Landing() {
  const { t } = useI18n();
  return (
    <div className="page-in min-h-screen overflow-x-clip">
      <PublicBar overlay>
        {(solid) => (
          <>
            <Link to="/login"><Button variant={solid ? 'secondary' : 'ghost'} size="sm" className={cx('ml-1', !solid && 'border border-white/30 text-white hover:bg-white/15 hover:text-white')}>{t('c.signIn')}</Button></Link>
            <Link to="/register" className="hidden sm:block"><Button size="sm" variant={solid ? 'primary' : 'accent'}>{t('c.register')}</Button></Link>
          </>
        )}
      </PublicBar>

      <Hero />
      <Personas />
      <Services />
      <Sectors />
      <How />
      <Authority />
      <Tongues />

      <section className="border-y border-line bg-surface">
        <div className="mx-auto max-w-[1240px] px-4 py-20 sm:px-6">
          <Reveal>
            <h2 className="display text-3xl sm:text-4xl">{t('land.est.title')}</h2>
            <p className="mt-3 max-w-[60ch] text-muted">{t('land.est.text')}</p>
          </Reveal>
          <Reveal kind="print" className="mt-9"><Estimator /></Reveal>
        </div>
      </section>

      <section className="mx-auto max-w-[820px] px-4 py-20 sm:px-6">
        <Reveal><h2 className="display text-3xl sm:text-4xl">{t('land.faq.title')}</h2></Reveal>
        <Reveal className="mt-8 divide-y divide-line border-y border-line">
          {[1, 2, 3, 4].map((n) => (
            <details key={n} className="group py-4">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-lg font-bold">
                {t(`land.faq.q${n}`)}
                <span className="text-2xl font-normal text-brand transition group-open:rotate-45" aria-hidden>+</span>
              </summary>
              <p className="mt-2 max-w-[68ch] text-muted">{t(`land.faq.a${n}`)}</p>
            </details>
          ))}
        </Reveal>
      </section>

      <section className="px-4 pb-20 sm:px-6">
        <Reveal kind="zoom" className="relative mx-auto max-w-[1240px] overflow-hidden rounded-[32px] px-6 py-20 text-center text-white sm:px-12">
          <Photo name="palmBeach" width={1400} className="!absolute inset-0" />
          <div className="absolute inset-0 bg-gradient-to-r from-[#171142]/90 via-[#171142]/70 to-[#171142]/90" aria-hidden />
          <Sticker icon={Play} r={-10} className="left-[6%] top-8 hidden sm:flex" />
          <Sticker icon={BedDouble} tone="violet" r={8} bob={7} className="bottom-8 left-[12%] hidden sm:flex" />
          <Sticker icon={KeyRound} r={12} bob={5} className="right-[7%] top-10 hidden sm:flex" />
          <Sticker icon={MessageCircle} tone="violet" r={-6} bob={8} className="bottom-10 right-[13%] hidden sm:flex" />
          <h2 className="display relative mx-auto max-w-[20ch] text-3xl text-white sm:text-5xl">{t('land.cta.title')}</h2>
          <p className="relative mx-auto mt-4 max-w-[52ch] font-medium">{t('land.cta.text')}</p>
          <div className="relative mt-8 flex flex-wrap justify-center gap-3">
            <Link to="/login"><Button size="lg" variant="accent">{t('land.cta.file')}</Button></Link>
            <Link to="/register"><Button size="lg" variant="secondary" className="border-transparent bg-white text-[#1d1647] hover:bg-[#fff6e6]">{t('land.footer.register')}</Button></Link>
          </div>
        </Reveal>
      </section>

      <footer className="bg-side text-side-text">
        <div className="mx-auto flex max-w-[1240px] flex-wrap items-start justify-between gap-8 px-4 py-12 sm:px-6">
          <div className="max-w-md">
            <BrandMark light />
            <p className="mt-4 text-sm text-side-muted">{t('land.footer.note')}</p>
            <p className="mt-3 text-[13px] text-side-muted">{t('land.footer.photos')} <PhotoCredits /></p>
          </div>
          <nav className="flex flex-col gap-2 text-sm font-semibold">
            <Link to="/login" className="hover:text-white">{t('c.signIn')}</Link>
            <Link to="/register" className="hover:text-white">{t('land.footer.register')}</Link>
            <Link to="/verify" className="hover:text-white">{t('land.footer.verify')}</Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
