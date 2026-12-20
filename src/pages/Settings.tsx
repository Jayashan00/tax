import { useState } from 'react';
import { Moon, RotateCcw, Sun } from 'lucide-react';
import { Button, Field, KeyVal, Modal, PageHeader, Panel, Switch, cx } from '@/components/ui';
import { LANGS, useI18n } from '@/i18n';
import { toast, useMe, useOfficer, useStore } from '@/store/store';

/** Settings for whoever is signed in — taxpayer or officer. */
export default function Settings() {
  const { t, date, country } = useI18n();
  const me = useMe();
  const officer = useOfficer();
  const { lang, theme, prefs, setLang, setTheme, setPrefs, updateTaxpayer, resetDemo } = useStore();
  const [f, setF] = useState({ contactName: me?.contactName ?? '', email: me?.email ?? '', phone: me?.phone ?? '', address: me?.address ?? '' });
  const [confirm, setConfirm] = useState(false);

  return (
    <>
      <PageHeader title={t('nav.settings')} sub={t('set.sub')} />
      <div className="grid items-start gap-5 xl:grid-cols-2">
        {me && (
          <Panel title={t('set.profile')}>
            <KeyVal cols={3} items={[[t('reg.business'), me.name], [t('c.tin'), me.tin], [t('c.sector'), t(`sector.${me.sector}`)], [t('reg.country'), country(me.country)], [t('set.registered'), date(me.registeredOn)], [t('c.status'), t(`st.${me.status}`)]]} />
            <div className="mt-5 grid gap-4 border-t border-line pt-5 sm:grid-cols-2">
              <Field label={t('reg.contactName')}><input className="field" value={f.contactName} onChange={(e) => setF({ ...f, contactName: e.target.value })} /></Field>
              <Field label={t('c.email')}><input className="field" type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></Field>
              <Field label={t('c.phone')}><input className="field" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} /></Field>
              <Field label={t('c.address')}><input className="field" value={f.address} onChange={(e) => setF({ ...f, address: e.target.value })} /></Field>
            </div>
            <Button className="mt-5" onClick={() => { updateTaxpayer(me.id, f); toast(t('set.saved')); }}>{t('c.save')}</Button>
          </Panel>
        )}
        {officer && (
          <Panel title={t('set.profile')}>
            <KeyVal items={[[t('c.name'), officer.name], [t('c.email'), officer.email], [t('team.role'), t(`orole.${officer.role}`)], [t('team.unit'), officer.unit]]} />
          </Panel>
        )}

        <div className="space-y-5">
          <Panel title={t('c.language')} sub={t('set.langSub')}>
            <div className="grid gap-2.5 sm:grid-cols-3">
              {LANGS.map((l) => (
                <button key={l.code} type="button" lang={l.code} aria-pressed={lang === l.code} onClick={() => setLang(l.code)} className={cx('rounded-lg border-2 px-4 py-3 text-left text-lg font-bold transition', lang === l.code ? 'border-brand bg-brand-soft text-brand-ink' : 'border-line hover:border-line-strong')}>
                  {l.label}
                </button>
              ))}
            </div>
          </Panel>
          <Panel title={t('set.appearance')}>
            <div className="grid gap-2.5 sm:grid-cols-2">
              {([['light', Sun], ['dark', Moon]] as const).map(([k, I]) => (
                <button key={k} type="button" aria-pressed={theme === k} onClick={() => setTheme(k)} className={cx('flex items-center gap-3 rounded-lg border-2 px-4 py-3 text-left font-bold transition', theme === k ? 'border-brand bg-brand-soft text-brand-ink' : 'border-line hover:border-line-strong')}>
                  <I className="h-5 w-5" />{t(k === 'light' ? 'c.lightMode' : 'c.darkMode')}
                </button>
              ))}
            </div>
          </Panel>
          <Panel title={t('set.notifications')}>
            <div className="divide-y divide-line">
              <Switch checked={prefs.email} onChange={(v) => setPrefs({ email: v })} label={t('set.n.email')} />
              <Switch checked={prefs.sms} onChange={(v) => setPrefs({ sms: v })} label={t('set.n.sms')} />
              <Switch checked={prefs.reminders} onChange={(v) => setPrefs({ reminders: v })} label={t('set.n.reminders')} />
            </div>
          </Panel>
          <Panel title={t('set.demo')} sub={t('set.demoSub')}>
            <Button variant="secondary" icon={RotateCcw} onClick={() => setConfirm(true)}>{t('set.reset')}</Button>
          </Panel>
        </div>
      </div>
      {confirm && (
        <Modal title={t('set.reset')} onClose={() => setConfirm(false)}
          footer={<><Button variant="ghost" onClick={() => setConfirm(false)}>{t('c.cancel')}</Button><Button variant="danger" onClick={() => { resetDemo(); setConfirm(false); toast(t('set.resetDone'), 'info'); }}>{t('set.reset')}</Button></>}>
          <p>{t('set.resetConfirm')}</p>
        </Modal>
      )}
    </>
  );
}
