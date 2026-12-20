import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Building2, Check, FileUp, MonitorSmartphone, Trash2 } from 'lucide-react';
import { Photo } from '@/components/Photo';
import { PublicBar, useDemoSwitch } from '@/components/Shell';
import { Button, Callout, Field, IconButton, KeyVal, cx } from '@/components/ui';
import { useI18n } from '@/i18n';
import { fileSize } from '@/lib/csv';
import { COUNTRIES, DIGITAL_TYPES, DISTRICTS, HOTEL_TYPES } from '@/lib/ref';
import { useStore } from '@/store/store';
import type { RegistrationInput } from '@/store/store';

const STEPS = ['type', 'business', 'contact', 'documents'] as const;

export default function Register() {
  const { t, country } = useI18n();
  const register = useStore((s) => s.registerTaxpayer);
  const go = useDemoSwitch();
  const [step, setStep] = useState(0);
  const [done, setDone] = useState('');
  const [agree, setAgree] = useState(false);
  const [touched, setTouched] = useState(false);
  const [f, setF] = useState<RegistrationInput>({ name: '', sector: 'hotel', subType: 'hotel', country: 'LK', district: 'colombo', address: '', contactName: '', email: '', phone: '', assetName: '', rooms: 20, url: '', docs: [] });
  const set = <K extends keyof RegistrationInput>(k: K, v: RegistrationInput[K]) => setF((p) => ({ ...p, [k]: v }));
  const hotel = f.sector === 'hotel';
  const emailOk = /^\S+@\S+\.\S+$/.test(f.email);
  const valid = [true, f.name.trim().length > 2 && f.address.trim().length > 3 && f.assetName.trim().length > 1, f.contactName.trim().length > 2 && emailOk && f.phone.trim().length > 6, agree][step];
  const req = (v: string) => touched && !v.trim() && t('reg.required');

  const next = () => {
    setTouched(true);
    if (!valid) return;
    setTouched(false);
    if (step < 3) return setStep(step + 1);
    setDone(register(f));
  };

  if (done)
    return (
      <div className="min-h-screen">
        <PublicBar />
        <div className="mx-auto max-w-[640px] px-4 py-16 sm:px-6">
          <span className="flex h-14 w-14 items-center justify-center rounded-full bg-good-soft text-good-ink"><Check className="h-7 w-7" /></span>
          <h1 className="display mt-5 text-3xl">{t('reg.done.title')}</h1>
          <p className="mt-3 text-muted">{t('reg.done.text', { name: f.name })}</p>
          <div className="mt-6 rounded-lg border border-line bg-surface p-5">
            <KeyVal items={[[t('reg.done.ref'), done], [t('c.status'), t('st.pending')], [t('reg.business'), f.name], [t('c.sector'), t(`sector.${f.sector}`)]]} />
          </div>
          <Callout className="mt-6" title={t('reg.done.demoTitle')}>{t('reg.done.demoText')}</Callout>
          <div className="mt-6 flex flex-wrap gap-3">
            <Button onClick={() => go('officer', '/gov/taxpayers')}>{t('reg.done.openConsole')}</Button>
            <Link to="/"><Button variant="secondary">{t('c.backHome')}</Button></Link>
          </div>
        </div>
      </div>
    );

  return (
    <div className="page-in min-h-screen">
      <PublicBar><Link to="/login"><Button variant="secondary" size="sm" className="ml-1">{t('c.signIn')}</Button></Link></PublicBar>
      <div className="mx-auto max-w-[760px] px-4 py-12 sm:px-6">
        <h1 className="display text-3xl">{t('reg.title')}</h1>
        <p className="mt-2 text-muted">{t('reg.sub')}</p>

        <ol className="mt-8 grid grid-cols-4 gap-2">
          {STEPS.map((s, i) => (
            <li key={s} className={cx('border-t-[3px] pt-2 text-[13px] font-semibold', i <= step ? 'border-brand text-ink' : 'border-line text-faint')}>
              <span className="tabular-nums">{i + 1}.</span> <span className="hidden sm:inline">{t(`reg.step.${s}`)}</span>
            </li>
          ))}
        </ol>

        <div className="mt-6 rounded-xl border border-line bg-surface p-6 sm:p-8">
          {step === 0 && (
            <div>
              <h2 className="text-xl">{t('reg.type.title')}</h2>
              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                {(['hotel', 'digital'] as const).map((s) => (
                  <button key={s} type="button" aria-pressed={f.sector === s}
                    onClick={() => setF((p) => ({ ...p, sector: s, subType: s === 'hotel' ? 'hotel' : 'streaming', country: s === 'hotel' ? 'LK' : 'US', district: s === 'hotel' ? 'colombo' : undefined }))}
                    className={cx('tilt group overflow-hidden rounded-xl border-2 text-left', f.sector === s ? 'border-brand bg-brand-soft' : 'border-line hover:border-line-strong')}>
                    <span className="relative block h-32 overflow-hidden">
                      <Photo name={s === 'hotel' ? 'poolSunset' : 'creator'} width={640} className="h-full w-full transition-transform duration-700 group-hover:scale-105" />
                      <span className="absolute left-3 top-3 flex h-10 w-10 items-center justify-center rounded-lg bg-[#fff6e6] text-[#2b1f6b] shadow-lg">{s === 'hotel' ? <Building2 className="h-5 w-5" /> : <MonitorSmartphone className="h-5 w-5" />}</span>
                    </span>
                    <span className="block p-5">
                      <span className="block text-lg font-bold">{t(`sector.${s}`)}</span>
                      <span className="mt-1 block text-sm text-muted">{t(`reg.type.${s}`)}</span>
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {step === 1 && (
            <div className="grid gap-4 sm:grid-cols-2">
              <h2 className="text-xl sm:col-span-2">{t('reg.step.business')}</h2>
              <Field label={t('reg.business')} error={req(f.name)} className="sm:col-span-2"><input className="field" value={f.name} onChange={(e) => set('name', e.target.value)} /></Field>
              <Field label={t(hotel ? 'reg.hotelType' : 'reg.serviceType')}>
                <select className="field" value={f.subType} onChange={(e) => set('subType', e.target.value)}>
                  {(hotel ? HOTEL_TYPES : DIGITAL_TYPES).map((k) => <option key={k} value={k}>{t(`${hotel ? 'htype' : 'dtype'}.${k}`)}</option>)}
                </select>
              </Field>
              {hotel ? (
                <Field label={t('c.district')}>
                  <select className="field" value={f.district} onChange={(e) => set('district', e.target.value)}>
                    {DISTRICTS.map((d) => <option key={d} value={d}>{t(`dist.${d}`)}</option>)}
                  </select>
                </Field>
              ) : (
                <Field label={t('reg.country')}>
                  <select className="field" value={f.country} onChange={(e) => set('country', e.target.value)}>
                    {COUNTRIES.filter((c) => c !== 'LK').map((c) => <option key={c} value={c}>{country(c)}</option>)}
                  </select>
                </Field>
              )}
              <Field label={t('c.address')} error={req(f.address)} className="sm:col-span-2"><input className="field" value={f.address} onChange={(e) => set('address', e.target.value)} /></Field>
              <Field label={t(hotel ? 'reg.propertyName' : 'reg.platformName')} error={req(f.assetName)} hint={t(hotel ? 'reg.propertyHint' : 'reg.platformHint')}>
                <input className="field" value={f.assetName} onChange={(e) => set('assetName', e.target.value)} />
              </Field>
              {hotel ? (
                <Field label={t('asset.rooms')}><input className="field" type="number" min={1} value={f.rooms} onChange={(e) => set('rooms', Number(e.target.value))} /></Field>
              ) : (
                <Field label={t('asset.url')}><input className="field" placeholder="https://" value={f.url} onChange={(e) => set('url', e.target.value)} /></Field>
              )}
            </div>
          )}

          {step === 2 && (
            <div className="grid gap-4 sm:grid-cols-2">
              <h2 className="text-xl sm:col-span-2">{t('reg.step.contact')}</h2>
              <Field label={t('reg.contactName')} error={req(f.contactName)} className="sm:col-span-2"><input className="field" value={f.contactName} onChange={(e) => set('contactName', e.target.value)} /></Field>
              <Field label={t('c.email')} error={touched && !emailOk && t('reg.emailInvalid')}><input className="field" type="email" value={f.email} onChange={(e) => set('email', e.target.value)} /></Field>
              <Field label={t('c.phone')} error={req(f.phone)}><input className="field" type="tel" value={f.phone} onChange={(e) => set('phone', e.target.value)} /></Field>
            </div>
          )}

          {step === 3 && (
            <div>
              <h2 className="text-xl">{t('reg.step.documents')}</h2>
              <p className="mt-1 text-sm text-muted">{t(hotel ? 'reg.docs.hotel' : 'reg.docs.digital')}</p>
              <label className="mt-5 flex cursor-pointer flex-col items-center rounded-lg border-2 border-dashed border-line-strong px-6 py-8 text-center transition hover:border-brand hover:bg-brand-soft/40">
                <FileUp className="h-7 w-7 text-brand" />
                <span className="mt-2 font-semibold">{t('doc.choose')}</span>
                <span className="text-[13px] text-muted">{t('doc.demoNote')}</span>
                <input type="file" multiple className="sr-only" onChange={(e) => { set('docs', [...f.docs, ...Array.from(e.target.files ?? []).map((x) => ({ name: x.name, size: x.size }))]); e.target.value = ''; }} />
              </label>
              <ul className="mt-3 divide-y divide-line">
                {f.docs.map((d, i) => (
                  <li key={i} className="flex items-center justify-between gap-3 py-2 text-sm">
                    <span className="min-w-0 truncate font-semibold">{d.name}</span>
                    <span className="flex shrink-0 items-center gap-2 text-muted">{fileSize(d.size)}<IconButton icon={Trash2} label={t('c.remove')} onClick={() => set('docs', f.docs.filter((_, j) => j !== i))} /></span>
                  </li>
                ))}
              </ul>
              <div className="mt-5 rounded-lg bg-surface-2 p-4">
                <KeyVal items={[[t('reg.business'), f.name], [t('c.sector'), t(`sector.${f.sector}`)], [t('reg.contactName'), f.contactName], [t('c.email'), f.email]]} />
              </div>
              <label className="mt-5 flex cursor-pointer items-start gap-3 text-sm">
                <input type="checkbox" className="mt-1" checked={agree} onChange={(e) => setAgree(e.target.checked)} />
                <span>{t('reg.declare')}</span>
              </label>
              {touched && !agree && <p className="mt-2 text-[13px] font-medium text-critical-ink">{t('reg.declareRequired')}</p>}
            </div>
          )}

          <div className="mt-8 flex justify-between gap-3">
            <Button variant="ghost" disabled={step === 0} onClick={() => { setStep(step - 1); setTouched(false); }}>{t('c.back')}</Button>
            <Button onClick={next}>{step === 3 ? t('reg.submit') : t('c.continue')}</Button>
          </div>
        </div>
      </div>
    </div>
  );
}
