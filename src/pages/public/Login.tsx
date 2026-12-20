import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Photo } from '@/components/Photo';
import type { PhotoKey } from '@/components/Photo';
import { useCycle } from '@/components/motion';
import { PublicBar, useDemoSwitch } from '@/components/Shell';
import { Button, Callout, Field, Seg, cx } from '@/components/ui';
import { useI18n } from '@/i18n';
import { DEMO } from '@/store/seed';
import { useStore } from '@/store/store';

type Who = 'hotel' | 'digital' | 'officer';
const WHO_PHOTO: Record<Who, PhotoKey> = { hotel: 'bell', digital: 'watching', officer: 'charts' };

export default function Login() {
  const { t } = useI18n();
  const navigate = useNavigate();
  const go = useDemoSwitch();
  const taxpayers = useStore((s) => s.taxpayers);
  const officers = useStore((s) => s.officers);
  const login = useStore((s) => s.login);
  const [role, setRole] = useState<'taxpayer' | 'officer'>('taxpayer');
  const demoMail = (r: 'taxpayer' | 'officer') => (r === 'officer' ? officers.find((o) => o.id === DEMO.officer)!.email : taxpayers.find((x) => x.id === DEMO.hotel)!.email);
  const [email, setEmail] = useState(demoMail('taxpayer'));
  const [password, setPassword] = useState('demo-password');
  const [error, setError] = useState('');
  const [scene] = useCycle(2, 6500);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const key = email.trim().toLowerCase();
    if (role === 'officer') {
      const o = officers.find((x) => x.email.toLowerCase() === key);
      if (!o) return setError(t('login.err.notFound'));
      if (!o.active) return setError(t('login.err.inactive'));
      login({ role: 'officer', id: o.id });
      return navigate('/gov');
    }
    const tp = taxpayers.find((x) => x.email.toLowerCase() === key || x.tin === key || x.id.toLowerCase() === key);
    if (!tp) return setError(t('login.err.notFound'));
    if (tp.status === 'pending') return setError(t('login.err.pending'));
    if (tp.status === 'rejected') return setError(t('login.err.rejected'));
    login({ role: 'taxpayer', id: tp.id });
    navigate('/app');
  };
  const who = (w: Who) => (w === 'officer' ? officers.find((o) => o.id === DEMO.officer)?.name : taxpayers.find((x) => x.id === DEMO[w])?.name);

  return (
    <div className="page-in min-h-screen">
      <PublicBar />
      <div className="mx-auto grid max-w-[1120px] items-start gap-8 px-4 py-10 sm:px-6 lg:grid-cols-[1fr_27rem]">
        <form onSubmit={submit} className="rounded-2xl border border-line bg-surface p-6 sm:p-9">
          <h1 className="display text-3xl">{t('login.title')}</h1>
          <p className="mt-2 text-muted">{t('login.sub')}</p>
          <Seg className="mt-7" value={role} onChange={(r) => { setRole(r); setEmail(demoMail(r)); setError(''); }}
            options={[{ value: 'taxpayer', label: t('login.asTaxpayer') }, { value: 'officer', label: t('login.asOfficer') }]} />
          <div className="mt-6 space-y-4">
            <Field label={t(role === 'officer' ? 'login.email' : 'login.emailOrTin')}>
              <input className="field" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="username" required />
            </Field>
            <Field label={t('login.password')} hint={t('login.passwordHint')}>
              <input className="field" type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="off" />
            </Field>
            {error && <Callout tone="critical">{error}</Callout>}
            <Button type="submit" size="lg" className="w-full">{t('c.signIn')}</Button>
          </div>
          <p className="mt-6 text-sm text-muted">{t('login.noAccount')} <Link to="/register" className="link">{t('login.registerLink')}</Link></p>
        </form>

        <aside className="overflow-hidden rounded-2xl text-white" style={{ background: '#171142' }}>
          <div className="relative h-48">
            <Photo name="poolSunset" width={900} eager zoom className={cx('!absolute inset-0 transition-opacity duration-1000', scene === 0 ? 'opacity-100' : 'opacity-0')} />
            <Photo name="creator" width={900} zoom className={cx('!absolute inset-0 transition-opacity duration-1000', scene === 1 ? 'opacity-100' : 'opacity-0')} />
            <div className="absolute inset-x-0 bottom-0 h-20" style={{ background: 'linear-gradient(transparent, #171142)' }} />
          </div>
          <div className="px-6 pb-6">
            <h2 className="text-xl text-white">{t('login.side.title')}</h2>
            <p className="mt-1.5 text-sm text-[#b8b0e6]">{t('login.side.text')}</p>
            <p className="mb-2.5 mt-6 text-[13px] font-semibold text-[#b8b0e6]">{t('login.demo.title')} — {t('login.demo.sub')}</p>
            <div className="space-y-2.5">
              {(['hotel', 'digital', 'officer'] as Who[]).map((w) => (
                <button key={w} type="button" onClick={() => go(w)} className="group flex w-full items-center gap-3.5 rounded-xl border border-white/15 px-3 py-2.5 text-left transition hover:border-white/40 hover:bg-white/[0.07]">
                  <Photo name={WHO_PHOTO[w]} width={160} className="h-14 w-14 shrink-0 rounded-xl ring-1 ring-white/20 transition-transform duration-300 group-hover:scale-105" />
                  <span className="min-w-0">
                    <span className="block font-bold text-white">{t(`guide.role.${w}`)}</span>
                    <span className="block truncate text-[13px] text-[#b8b0e6]">{who(w)}</span>
                  </span>
                </button>
              ))}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
