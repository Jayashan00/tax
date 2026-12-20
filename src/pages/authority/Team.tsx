import { useState } from 'react';
import { Check, Minus, Plus } from 'lucide-react';
import { Avatar, Badge, Button, Field, Modal, PageHeader, Panel, Switch } from '@/components/ui';
import { useI18n } from '@/i18n';
import { toast, useStore } from '@/store/store';
import type { OfficerRole } from '@/store/types';

const ROLES: OfficerRole[] = ['admin', 'assessor', 'auditor', 'collector'];
// capability → roles allowed
const MATRIX: [string, OfficerRole[]][] = [
  ['review', ['admin', 'assessor']],
  ['registrations', ['admin', 'assessor']],
  ['collections', ['admin', 'collector']],
  ['audits', ['admin', 'auditor']],
  ['notices', ['admin', 'assessor', 'auditor', 'collector']],
  ['rules', ['admin']],
  ['team', ['admin']],
];

export default function Team() {
  const { t } = useI18n();
  const officers = useStore((s) => s.officers);
  const me = useStore((s) => s.session?.id);
  const saveOfficer = useStore((s) => s.saveOfficer);
  const toggle = useStore((s) => s.toggleOfficer);
  const [open, setOpen] = useState(false);
  const [f, setF] = useState({ name: '', email: '', role: 'assessor' as OfficerRole, unit: '' });
  const ok = f.name.trim().length > 2 && /^\S+@\S+\.\S+$/.test(f.email);

  return (
    <>
      <PageHeader title={t('nav.team')} sub={t('team.sub')} actions={<Button icon={Plus} onClick={() => setOpen(true)}>{t('team.add')}</Button>} />
      <div className="grid items-start gap-5 xl:grid-cols-[1.2fr_1fr]">
        <Panel title={t('team.officers')} flush>
          <ul className="divide-y divide-line">
            {officers.map((o) => (
              <li key={o.id} className="flex flex-wrap items-center gap-3 px-5 py-3.5">
                <Avatar name={o.name} />
                <div className="min-w-[10rem] flex-1">
                  <p className="font-bold">{o.name} {o.id === me && <Badge tone="brand">{t('team.you')}</Badge>}</p>
                  <p className="text-[13px] text-muted">{o.email} — {o.unit}</p>
                </div>
                <Badge tone={o.role === 'admin' ? 'accent' : 'neutral'}>{t(`orole.${o.role}`)}</Badge>
                <div className={o.id === me ? 'pointer-events-none opacity-40' : ''}><Switch checked={o.active} onChange={() => toggle(o.id)} label={<span className="text-[13px] text-muted">{t(o.active ? 'asset.active' : 'asset.inactive')}</span>} /></div>
              </li>
            ))}
          </ul>
        </Panel>
        <Panel title={t('team.permissions')} sub={t('team.permissionsSub')} flush>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-line text-[13px] text-muted">
                  <th className="px-5 py-2.5 text-left font-semibold">{t('team.capability')}</th>
                  {ROLES.map((r) => <th key={r} className="px-2 py-2.5 text-center font-semibold">{t(`orole.${r}`)}</th>)}
                </tr>
              </thead>
              <tbody>
                {MATRIX.map(([cap, roles]) => (
                  <tr key={cap} className="border-b border-line last:border-0">
                    <td className="px-5 py-2.5">{t(`team.cap.${cap}`)}</td>
                    {ROLES.map((r) => (
                      <td key={r} className="px-2 py-2.5 text-center">{roles.includes(r) ? <Check className="mx-auto h-4 w-4 text-good-ink" aria-label={t('c.yes')} /> : <Minus className="mx-auto h-4 w-4 text-line-strong" aria-label={t('c.no')} />}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
      </div>
      {open && (
        <Modal title={t('team.add')} onClose={() => setOpen(false)}
          footer={<><Button variant="ghost" onClick={() => setOpen(false)}>{t('c.cancel')}</Button><Button disabled={!ok} onClick={() => { saveOfficer({ ...f, name: f.name.trim(), unit: f.unit.trim() || '—' }); toast(t('team.added')); setOpen(false); setF({ name: '', email: '', role: 'assessor', unit: '' }); }}>{t('c.save')}</Button></>}>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={t('c.name')}><input className="field" autoFocus value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field>
            <Field label={t('c.email')}><input className="field" type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></Field>
            <Field label={t('team.role')}>
              <select className="field" value={f.role} onChange={(e) => setF({ ...f, role: e.target.value as OfficerRole })}>{ROLES.map((r) => <option key={r} value={r}>{t(`orole.${r}`)}</option>)}</select>
            </Field>
            <Field label={t('team.unit')}><input className="field" value={f.unit} onChange={(e) => setF({ ...f, unit: e.target.value })} /></Field>
          </div>
        </Modal>
      )}
    </>
  );
}
