import { useMemo } from 'react';
import { useStore } from '@/store/store';
import type { Lang } from '@/store/types';
import en from './en';
import si from './si';
import ta from './ta';

const dicts: Record<Lang, Record<string, string>> = { en, si, ta };
const CURRENCY: Record<Lang, string> = { en: 'LKR', si: 'රු.', ta: 'ரூ.' };

export const LANGS: { code: Lang; label: string; short: string }[] = [
  { code: 'en', label: 'English', short: 'EN' },
  { code: 'si', label: 'සිංහල', short: 'සිං' },
  { code: 'ta', label: 'தமிழ்', short: 'த' },
];

export type Params = Record<string, string | number | undefined>;

export function translate(lang: Lang, key: string, params?: Params) {
  let s = dicts[lang][key] ?? dicts.en[key] ?? key;
  if (params) for (const k of Object.keys(params)) s = s.split(`{${k}}`).join(String(params[k] ?? ''));
  return s;
}
export const hasKey = (key: string) => key in dicts.en;

// Month names are kept here rather than left to the browser: not every
// browser ships Sinhala or Tamil locale data, and the three must stay in step.
const MONTHS: Record<Lang, { long: string[]; short: string[] }> = {
  en: {
    long: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
    short: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
  },
  si: {
    long: ['ජනවාරි', 'පෙබරවාරි', 'මාර්තු', 'අප්‍රේල්', 'මැයි', 'ජූනි', 'ජූලි', 'අගෝස්තු', 'සැප්තැම්බර්', 'ඔක්තෝබර්', 'නොවැම්බර්', 'දෙසැම්බර්'],
    short: ['ජන', 'පෙබ', 'මාර්', 'අප්‍රේ', 'මැයි', 'ජූනි', 'ජූලි', 'අගෝ', 'සැප්', 'ඔක්', 'නොවැ', 'දෙසැ'],
  },
  ta: {
    long: ['ஜனவரி', 'பெப்ரவரி', 'மார்ச்', 'ஏப்ரல்', 'மே', 'ஜூன்', 'ஜூலை', 'ஆகஸ்ட்', 'செப்டெம்பர்', 'ஒக்டோபர்', 'நவம்பர்', 'டிசம்பர்'],
    short: ['ஜன', 'பெப்', 'மார்', 'ஏப்', 'மே', 'ஜூன்', 'ஜூலை', 'ஆக', 'செப்', 'ஒக்', 'நவ', 'டிச'],
  },
};

function make(lang: Lang) {
  const t = (key: string, params?: Params) => translate(lang, key, params);
  const nf0 = new Intl.NumberFormat('en-LK', { maximumFractionDigits: 0 });
  const nf2 = new Intl.NumberFormat('en-LK', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const m = MONTHS[lang];
  const cur = CURRENCY[lang];
  const asDate = (v: string | Date) => (typeof v === 'string' ? new Date(v) : v);
  const pParts = (p: string) => p.split('-').map(Number) as [number, number];
  const date = (v: string | Date) => {
    const d = asDate(v);
    return lang === 'si' ? `${d.getFullYear()} ${m.short[d.getMonth()]} ${d.getDate()}` : `${d.getDate()} ${m.short[d.getMonth()]} ${d.getFullYear()}`;
  };
  const period = (p: string) => {
    const [y, mo] = pParts(p);
    return lang === 'si' ? `${y} ${m.long[mo - 1]}` : `${m.long[mo - 1]} ${y}`;
  };

  return {
    lang,
    t,
    cur,
    num: (n: number) => nf0.format(n),
    money: (n: number, dp: 0 | 2 = 0) => `${cur} ${(dp ? nf2 : nf0).format(n)}`,
    /** Compact money for headline figures: LKR 1.24 Bn */
    short: (n: number) => {
      const a = Math.abs(n);
      if (a >= 1e9) return `${cur} ${(n / 1e9).toFixed(2)} ${t('unit.bn')}`;
      if (a >= 1e6) return `${cur} ${(n / 1e6).toFixed(a >= 1e8 ? 0 : 1)} ${t('unit.mn')}`;
      if (a >= 1e3) return `${cur} ${(n / 1e3).toFixed(0)}${t('unit.k')}`;
      return `${cur} ${nf0.format(n)}`;
    },
    /** Shortest form, for chart axes and map tiles. */
    axis: (n: number) => {
      const a = Math.abs(n);
      if (a >= 1e9) return `${(n / 1e9).toFixed(1)} ${t('unit.bnS')}`;
      if (a >= 1e6) return `${(n / 1e6).toFixed(a >= 1e8 ? 0 : 1).replace(/\.0$/, '')} ${t('unit.mnS')}`;
      if (a >= 1e3) return `${(n / 1e3).toFixed(0)}${t('unit.k')}`;
      return String(Math.round(n));
    },
    pct: (n: number, dp = 0) => `${(n * 100).toFixed(dp)}%`,
    date,
    dateTime: (iso: string) => {
      const d = new Date(iso);
      const hm = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
      return lang === 'si' ? `${m.short[d.getMonth()]} ${d.getDate()}, ${hm}` : `${d.getDate()} ${m.short[d.getMonth()]}, ${hm}`;
    },
    period,
    periodShort: (p: string) => `${m.short[pParts(p)[1] - 1]} ’${p.slice(2, 4)}`,
    ago: (iso: string) => {
      const mins = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
      if (mins < 1) return t('rel.now');
      if (mins < 60) return t('rel.min', { n: mins });
      if (mins < 1440) return t('rel.hour', { n: Math.round(mins / 60) });
      if (mins < 2880) return t('rel.yesterday');
      if (mins < 43200) return t('rel.day', { n: Math.round(mins / 1440) });
      return date(iso);
    },
    country: (code: string) => (hasKey(`country.${code}`) ? t(`country.${code}`) : code),
    /** Seeded officer notes are stored as "@key" so they follow the language. */
    note: (s?: string) => (!s ? '' : s.startsWith('@') ? t(s.slice(1)) : s),
    /** Notices and log lines carry raw params; format the known ones. */
    fill: (params?: Record<string, string | number>) => {
      if (!params) return undefined;
      const out: Params = { ...params };
      if (typeof params.period === 'string') out.period = period(params.period);
      if (typeof params.amount === 'number') out.amount = `${cur} ${nf0.format(params.amount)}`;
      if (typeof params.note === 'string' && params.note.startsWith('@')) out.note = t(params.note.slice(1));
      return out;
    },
  };
}

export type I18n = ReturnType<typeof make>;
const cache = new Map<Lang, I18n>();
export function useI18n(): I18n {
  const lang = useStore((s) => s.lang);
  return useMemo(() => {
    if (!cache.has(lang)) cache.set(lang, make(lang));
    return cache.get(lang)!;
  }, [lang]);
}
