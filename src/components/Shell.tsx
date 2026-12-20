import { useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Bell, Building2, ChevronsUpDown, Compass, Landmark, Languages, LogOut, Menu as MenuIcon, MonitorSmartphone, Moon, Search, Settings, Sun, X } from 'lucide-react';
import { LANGS, useI18n } from '@/i18n';
import { lastPeriod } from '@/lib/tax';
import { DEMO } from '@/store/seed';
import { useMe, useOfficer, useStore } from '@/store/store';
import { Avatar, Badge, Button, Drawer, IconButton, Menu, MenuItem, cx } from './ui';
import type { Icon } from './ui';

export interface NavItem { to: string; label: string; icon: Icon; badge?: number; end?: boolean }
export interface NavGroup { label: string; items: NavItem[] }

export function BrandMark({ className, light }: { className?: string; light?: boolean }) {
  return (
    <span className={cx('inline-flex items-center gap-2.5', className)}>
      <svg viewBox="0 0 32 32" className="h-8 w-8 shrink-0" aria-hidden>
        <rect width="32" height="32" rx="7" fill="rgb(var(--brand-solid))" />
        <path d="M8 9.5l6.2 13h3.6L24 9.5h-3.7l-4.3 9.6-4.3-9.6z" fill="#fff" />
        <circle cx="24.5" cy="23" r="2.5" fill="rgb(var(--accent))" />
      </svg>
      <span className={cx('text-lg font-extrabold tracking-tight', light ? 'text-white' : 'text-ink')}>VariHub</span>
    </span>
  );
}

export function LanguageSwitch({ compact, dark }: { compact?: boolean; dark?: boolean }) {
  const lang = useStore((s) => s.lang);
  const setLang = useStore((s) => s.setLang);
  const { t } = useI18n();
  if (compact)
    return (
      <Menu trigger={() => <IconButton icon={Languages} label={t('c.language')} className={dark ? 'text-side-text hover:bg-white/10 hover:text-white' : ''} />}>
        {(close) => LANGS.map((l) => <MenuItem key={l.code} active={l.code === lang} onClick={() => { setLang(l.code); close(); }}>{l.label}</MenuItem>)}
      </Menu>
    );
  return (
    <div role="radiogroup" aria-label={t('c.language')} className={cx('inline-flex rounded-md p-0.5', dark ? 'bg-white/10' : 'border border-line-strong bg-surface-2')}>
      {LANGS.map((l) => (
        <button key={l.code} type="button" role="radio" aria-checked={lang === l.code} lang={l.code} onClick={() => setLang(l.code)}
          className={cx('rounded-[5px] px-2.5 py-1 text-[13px] font-semibold transition', lang === l.code ? (dark ? 'bg-white text-[#1d1647]' : 'bg-surface text-ink shadow-sm') : dark ? 'text-side-text hover:text-white' : 'text-muted hover:text-ink')}>
          {l.label}
        </button>
      ))}
    </div>
  );
}

export function ThemeToggle({ dark }: { dark?: boolean }) {
  const theme = useStore((s) => s.theme);
  const setTheme = useStore((s) => s.setTheme);
  const { t } = useI18n();
  return <IconButton icon={theme === 'dark' ? Sun : Moon} label={t(theme === 'dark' ? 'c.lightMode' : 'c.darkMode')} onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')} className={dark ? 'text-side-text hover:bg-white/10 hover:text-white' : ''} />;
}

export function DemoRibbon() {
  const { t } = useI18n();
  return (
    <p className="no-print bg-accent-soft px-4 py-1.5 text-center text-[13px] font-semibold text-accent-ink">
      <span className="sm:hidden">{t('demo.ribbonShort')}</span>
      <span className="hidden sm:inline">{t('demo.ribbon')}</span>
    </p>
  );
}

/** Jump between the three demo accounts without going through sign-in. */
export function useDemoSwitch() {
  const login = useStore((s) => s.login);
  const navigate = useNavigate();
  return (who: 'digital' | 'hotel' | 'officer', to?: string) => {
    login(who === 'officer' ? { role: 'officer', id: DEMO.officer } : { role: 'taxpayer', id: DEMO[who] });
    navigate(to ?? (who === 'officer' ? '/gov' : '/app'));
  };
}

function DemoGuide({ onClose }: { onClose: () => void }) {
  const { t, period } = useI18n();
  const go = useDemoSwitch();
  const steps: [string, 'digital' | 'hotel' | 'officer', string][] = [
    ['file', 'hotel', '/app/file'],
    ['review', 'officer', '/gov/returns'],
    ['pay', 'hotel', '/app/payments'],
    ['reconcile', 'officer', '/gov/payments'],
    ['monitor', 'officer', '/gov/compliance'],
    ['amend', 'digital', '/app/returns'],
  ];
  return (
    <Drawer title={t('guide.title')} sub={t('guide.sub')} onClose={onClose}>
      <ol className="space-y-3">
        {steps.map(([key, who, to], i) => (
          <li key={key} className="flex gap-4 rounded-lg border border-line bg-surface p-4">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-soft font-bold text-brand-ink">{i + 1}</span>
            <div className="min-w-0 flex-1">
              <p className="font-bold">{t(`guide.${key}.t`)}</p>
              <p className="mt-0.5 text-sm text-muted">{t(`guide.${key}.d`, { period: period(lastPeriod()) })}</p>
              <Button size="sm" variant="subtle" className="mt-3" onClick={() => { go(who, to); onClose(); }}>
                {t('guide.openAs', { role: t(`guide.role.${who}`) })}
              </Button>
            </div>
          </li>
        ))}
      </ol>
      <p className="text-sm text-muted">{t('guide.note')}</p>
    </Drawer>
  );
}

function Palette({ groups, onClose }: { groups: NavGroup[]; onClose: () => void }) {
  const { t } = useI18n();
  const navigate = useNavigate();
  const session = useStore((s) => s.session);
  const taxpayers = useStore((s) => s.taxpayers);
  const returns = useStore((s) => s.returns);
  const [q, setQ] = useState('');
  const [idx, setIdx] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    input.current?.focus();
  }, []);
  const results = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const pages = groups.flatMap((g) => g.items.map((i) => ({ id: i.to, label: t(i.label), hint: t(g.label), to: i.to, icon: i.icon })));
    const extra = session?.role === 'officer'
      ? taxpayers.map((x) => ({ id: x.id, label: x.name, hint: `${t('c.tin')} ${x.tin}`, to: `/gov/taxpayers/${x.id}`, icon: (x.sector === 'hotel' ? Building2 : MonitorSmartphone) as Icon }))
      : returns.filter((r) => r.taxpayerId === session?.id).map((r) => ({ id: r.id, label: r.ref, hint: t(`st.${r.status}`), to: `/app/returns/${r.id}`, icon: Search as Icon }));
    const all = needle ? [...pages, ...extra].filter((x) => `${x.label} ${x.hint}`.toLowerCase().includes(needle)) : pages;
    return all.slice(0, 9);
  }, [q, groups, taxpayers, returns, session, t]);
  const open = (to: string) => { navigate(to); onClose(); };
  return (
    <div className="no-print fixed inset-0 z-50 flex items-start justify-center bg-[rgb(18_14_48/0.55)] px-4 pt-[12vh]" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="w-full max-w-xl animate-pop-in overflow-hidden rounded-xl bg-surface shadow-pop">
        <div className="flex items-center gap-3 border-b border-line px-4">
          <Search className="h-5 w-5 text-faint" />
          <input ref={input} value={q} onChange={(e) => { setQ(e.target.value); setIdx(0); }} placeholder={t('palette.placeholder')}
            className="h-14 flex-1 bg-transparent text-base outline-none placeholder:text-faint"
            onKeyDown={(e) => {
              if (e.key === 'Escape') onClose();
              if (e.key === 'ArrowDown') { e.preventDefault(); setIdx((i) => Math.min(results.length - 1, i + 1)); }
              if (e.key === 'ArrowUp') { e.preventDefault(); setIdx((i) => Math.max(0, i - 1)); }
              if (e.key === 'Enter' && results[idx]) open(results[idx].to);
            }} />
          <kbd className="rounded border border-line px-1.5 py-0.5 text-xs text-muted">Esc</kbd>
        </div>
        <ul className="max-h-[50vh] overflow-y-auto p-2">
          {results.length === 0 && <li className="px-3 py-6 text-center text-sm text-muted">{t('c.noResults')}</li>}
          {results.map((r, i) => (
            <li key={r.id}>
              <button type="button" onMouseEnter={() => setIdx(i)} onClick={() => open(r.to)} className={cx('flex w-full items-center gap-3 rounded-md px-3 py-2.5 text-left text-sm', i === idx && 'bg-brand-soft text-brand-ink')}>
                <r.icon className="h-4 w-4 shrink-0" />
                <span className="min-w-0 flex-1 truncate font-semibold">{r.label}</span>
                <span className="shrink-0 text-[13px] text-muted">{r.hint}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

export function AppShell({ groups, area, bell }: { groups: NavGroup[]; area: 'taxpayer' | 'authority'; bell: { count: number; to: string } }) {
  const { t } = useI18n();
  const navigate = useNavigate();
  const location = useLocation();
  const me = useMe();
  const officer = useOfficer();
  const logout = useStore((s) => s.logout);
  const go = useDemoSwitch();
  const [drawer, setDrawer] = useState(false);
  const [palette, setPalette] = useState(false);
  const [guide, setGuide] = useState(false);
  useEffect(() => {
    setDrawer(false);
  }, [location.pathname]);
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setPalette((p) => !p); }
    };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, []);
  const name = me?.name ?? officer?.name ?? '';
  const role = me ? t(`sector.${me.sector}`) : officer ? t(`orole.${officer.role}`) : '';

  const sidebar = (
    <div className="flex h-full flex-col bg-side text-side-text">
      <div className="flex h-16 items-center justify-between px-5">
        <BrandMark light />
        <span className="rounded-full bg-accent px-2 py-0.5 text-[11px] font-bold text-[#2a1500]">{t('demo.chip')}</span>
      </div>
      <p className="mx-5 mb-3 rounded-md bg-white/[0.07] px-3 py-2 text-[13px] font-semibold text-white">{t(area === 'authority' ? 'shell.authority' : 'shell.taxpayer')}</p>
      <nav className="flex-1 space-y-5 overflow-y-auto px-3 pb-6" aria-label={t('shell.nav')}>
        {groups.map((g) => (
          <div key={g.label}>
            <p className="px-3 pb-1.5 text-xs font-semibold text-side-muted">{t(g.label)}</p>
            <ul className="space-y-0.5">
              {g.items.map((it) => (
                <li key={it.to}>
                  <NavLink to={it.to} end={it.end}
                    className={({ isActive }) => cx('relative flex items-center gap-3 rounded-md px-3 py-2 text-sm font-semibold transition', isActive ? 'bg-white/[0.12] text-white' : 'text-side-text/85 hover:bg-white/[0.06] hover:text-white')}>
                    {({ isActive }) => (
                      <>
                        {isActive && <span className="absolute inset-y-1.5 left-0 w-[3px] rounded-full bg-accent" aria-hidden />}
                        <it.icon className="h-[18px] w-[18px] shrink-0" />
                        <span className="min-w-0 flex-1 leading-snug">{t(it.label)}</span>
                        {!!it.badge && <span className="rounded-full bg-accent px-1.5 text-xs font-bold text-[#2a1500]">{it.badge}</span>}
                      </>
                    )}
                  </NavLink>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>
      <button type="button" onClick={() => setGuide(true)} className="mx-3 mb-3 flex items-center gap-3 rounded-md border border-side-line px-3 py-2.5 text-left text-sm font-semibold text-white transition hover:bg-white/[0.06]">
        <Compass className="h-[18px] w-[18px] shrink-0 text-accent" />
        {t('guide.open')}
      </button>
    </div>
  );

  return (
    <div className="min-h-screen">
      <aside className="no-print fixed inset-y-0 left-0 z-30 hidden w-[268px] lg:block">{sidebar}</aside>
      {drawer && (
        <div className="no-print fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-[rgb(18_14_48/0.55)]" onClick={() => setDrawer(false)} />
          <div className="relative h-full w-[280px] animate-pop-in">
            {sidebar}
            <IconButton icon={X} label={t('c.close')} onClick={() => setDrawer(false)} className="absolute right-[-44px] top-3 bg-surface" />
          </div>
        </div>
      )}
      <div className="lg:pl-[268px]">
        <DemoRibbon />
        <header className="no-print sticky top-0 z-20 flex h-16 items-center gap-2 border-b border-line bg-bg/90 px-4 backdrop-blur sm:px-6 lg:px-8">
          <IconButton icon={MenuIcon} label={t('shell.nav')} onClick={() => setDrawer(true)} className="lg:hidden" />
          <button type="button" onClick={() => setPalette(true)} className="flex h-10 min-w-0 flex-1 items-center gap-2.5 rounded-md border border-line-strong bg-surface px-3 text-left text-sm text-faint transition hover:border-faint sm:max-w-sm">
            <Search className="h-4 w-4 shrink-0" />
            <span className="min-w-0 flex-1 truncate">{t('palette.open')}</span>
            <kbd className="hidden rounded border border-line px-1.5 text-xs sm:inline">Ctrl K</kbd>
          </button>
          <div className="ml-auto flex items-center gap-1.5">
            <div className="hidden xl:block"><LanguageSwitch /></div>
            <div className="xl:hidden"><LanguageSwitch compact /></div>
            <ThemeToggle />
            <button type="button" aria-label={t('shell.alerts', { n: bell.count })} title={t('shell.alerts', { n: bell.count })} onClick={() => navigate(bell.to)} className="relative inline-flex h-9 w-9 items-center justify-center rounded-md text-muted transition hover:bg-surface-2 hover:text-ink">
              <Bell className="h-[18px] w-[18px]" />
              {bell.count > 0 && <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-critical px-1 text-[10px] font-bold text-white">{bell.count > 9 ? '9+' : bell.count}</span>}
            </button>
            <Menu trigger={() => (
              <button type="button" className="ml-1 flex items-center gap-2.5 rounded-md py-1 pl-1 pr-2 transition hover:bg-surface-2">
                <Avatar name={name} />
                <span className="hidden min-w-0 text-left md:block">
                  <span className="block max-w-[11rem] truncate text-sm font-bold leading-tight">{name}</span>
                  <span className="block text-xs text-muted">{role}</span>
                </span>
                <ChevronsUpDown className="hidden h-4 w-4 text-faint md:block" />
              </button>
            )}>
              {(close) => (
                <>
                  <p className="px-2.5 pb-1 pt-1.5 text-xs font-semibold text-muted">{t('shell.switch')}</p>
                  <MenuItem icon={MonitorSmartphone} active={me?.id === DEMO.digital} onClick={() => { go('digital'); close(); }}>{t('guide.role.digital')}</MenuItem>
                  <MenuItem icon={Building2} active={me?.id === DEMO.hotel} onClick={() => { go('hotel'); close(); }}>{t('guide.role.hotel')}</MenuItem>
                  <MenuItem icon={Landmark} active={!!officer} onClick={() => { go('officer'); close(); }}>{t('guide.role.officer')}</MenuItem>
                  <div className="my-1.5 border-t border-line" />
                  <MenuItem icon={Settings} onClick={() => { navigate(area === 'authority' ? '/gov/settings' : '/app/settings'); close(); }}>{t('nav.settings')}</MenuItem>
                  <MenuItem icon={LogOut} onClick={() => { logout(); navigate('/'); }}>{t('c.signOut')}</MenuItem>
                </>
              )}
            </Menu>
          </div>
        </header>
        <main className="mx-auto max-w-[1320px] px-4 py-7 sm:px-6 lg:px-8">
          <div key={location.pathname} className="page-in"><Outlet /></div>
        </main>
      </div>
      {palette && <Palette groups={groups} onClose={() => setPalette(false)} />}
      {guide && <DemoGuide onClose={() => setGuide(false)} />}
    </div>
  );
}

/** Top bar for the public pages. */
export function PublicBar({ children, overlay }: { children?: ReactNode | ((solid: boolean) => ReactNode); overlay?: boolean }) {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    if (!overlay) return;
    const on = () => setScrolled(window.scrollY > 24);
    on();
    window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, [overlay]);
  const dark = !!overlay && !scrolled;
  return (
    <>
      <DemoRibbon />
      <header className={cx('no-print sticky top-0 z-30 border-b transition-colors duration-300', dark ? 'border-transparent bg-transparent' : 'border-line bg-bg/90 backdrop-blur')}>
        <div className="mx-auto flex h-16 max-w-[1240px] items-center gap-3 px-4 sm:px-6">
          <NavLink to="/" aria-label="VariHub"><BrandMark light={dark} /></NavLink>
          <Badge tone="accent" className="hidden sm:inline-flex">Demo</Badge>
          <div className="ml-auto flex items-center gap-1.5">
            <div className="hidden md:block"><LanguageSwitch dark={dark} /></div>
            <div className="md:hidden"><LanguageSwitch compact dark={dark} /></div>
            <ThemeToggle dark={dark} />
            {typeof children === 'function' ? children(!dark) : children}
          </div>
        </div>
      </header>
    </>
  );
}
