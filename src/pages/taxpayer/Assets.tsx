import { useState } from 'react';
import { BedDouble, Building2, Globe, MapPin, MonitorSmartphone, PencilLine, Plus } from 'lucide-react';
import { Badge, Button, EmptyState, Field, IconButton, Modal, PageHeader, Panel, Switch } from '@/components/ui';
import { useI18n } from '@/i18n';
import { useTaxpayerData } from '@/lib/hooks';
import { DIGITAL_TYPES, DISTRICTS, HOTEL_TYPES } from '@/lib/ref';
import { toast, useStore } from '@/store/store';
import type { Asset } from '@/store/types';

type Draft = Partial<Asset> & { name: string; category: string };

export default function Assets() {
  const { t } = useI18n();
  const sid = useStore((s) => s.session?.id)!;
  const saveAsset = useStore((s) => s.saveAsset);
  const toggle = useStore((s) => s.toggleAsset);
  const { tp, assets } = useTaxpayerData(sid);
  const hotel = tp!.sector === 'hotel';
  const [edit, setEdit] = useState<Draft | null>(null);
  const blank: Draft = hotel ? { name: '', category: 'hotel', district: 'colombo', rooms: 20, stars: 3 } : { name: '', category: 'streaming', url: '' };
  const I = hotel ? Building2 : MonitorSmartphone;
  const save = () => {
    if (!edit || edit.name.trim().length < 2) return;
    saveAsset({ ...edit, taxpayerId: sid, kind: hotel ? 'property' : 'platform' });
    toast(t('asset.saved'));
    setEdit(null);
  };

  return (
    <>
      <PageHeader title={t(hotel ? 'nav.properties' : 'nav.platforms')} sub={t(hotel ? 'asset.subHotel' : 'asset.subDigital')}
        actions={<Button icon={Plus} onClick={() => setEdit(blank)}>{t(hotel ? 'asset.addProperty' : 'asset.addPlatform')}</Button>} />
      {assets.length === 0 ? (
        <Panel><EmptyState icon={I} title={t('asset.empty')} action={<Button icon={Plus} onClick={() => setEdit(blank)}>{t(hotel ? 'asset.addProperty' : 'asset.addPlatform')}</Button>} /></Panel>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {assets.map((a) => (
            <article key={a.id} className="rounded-lg border border-line bg-surface p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 items-start gap-3">
                  <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-md ${hotel ? 'bg-accent-soft text-accent-ink' : 'bg-brand-soft text-brand-ink'}`}><I className="h-5 w-5" /></span>
                  <div className="min-w-0">
                    <h3 className="truncate text-base">{a.name}</h3>
                    <p className="text-[13px] text-muted">{t(`${hotel ? 'htype' : 'dtype'}.${a.category}`)}</p>
                  </div>
                </div>
                <IconButton icon={PencilLine} label={t('c.edit')} onClick={() => setEdit(a)} />
              </div>
              <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-1.5 text-sm text-muted">
                {hotel ? (
                  <>
                    <li className="flex items-center gap-1.5"><MapPin className="h-4 w-4" />{t(`dist.${a.district}`)}</li>
                    <li className="flex items-center gap-1.5"><BedDouble className="h-4 w-4" />{t('file.rooms', { n: a.rooms ?? 0 })}</li>
                  </>
                ) : (
                  <li className="flex min-w-0 items-center gap-1.5"><Globe className="h-4 w-4 shrink-0" /><span className="truncate">{a.url || '—'}</span></li>
                )}
              </ul>
              <div className="mt-3 flex items-center justify-between border-t border-line pt-2">
                <Badge tone={a.active ? 'good' : 'neutral'}>{t(a.active ? 'asset.active' : 'asset.inactive')}</Badge>
                <div className="w-auto"><Switch checked={a.active} onChange={() => toggle(a.id)} label={<span className="text-[13px] text-muted">{t('asset.include')}</span>} /></div>
              </div>
            </article>
          ))}
        </div>
      )}

      {edit && (
        <Modal title={t(edit.id ? 'c.edit' : hotel ? 'asset.addProperty' : 'asset.addPlatform')} onClose={() => setEdit(null)}
          footer={<><Button variant="ghost" onClick={() => setEdit(null)}>{t('c.cancel')}</Button><Button onClick={save} disabled={edit.name.trim().length < 2}>{t('c.save')}</Button></>}>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={t('c.name')} className="sm:col-span-2"><input className="field" autoFocus value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} /></Field>
            <Field label={t('c.type')}>
              <select className="field" value={edit.category} onChange={(e) => setEdit({ ...edit, category: e.target.value })}>
                {(hotel ? HOTEL_TYPES : DIGITAL_TYPES).map((k) => <option key={k} value={k}>{t(`${hotel ? 'htype' : 'dtype'}.${k}`)}</option>)}
              </select>
            </Field>
            {hotel ? (
              <>
                <Field label={t('c.district')}>
                  <select className="field" value={edit.district} onChange={(e) => setEdit({ ...edit, district: e.target.value })}>{DISTRICTS.map((x) => <option key={x} value={x}>{t(`dist.${x}`)}</option>)}</select>
                </Field>
                <Field label={t('asset.rooms')} hint={t('asset.roomsHint')}><input className="field" type="number" min={1} value={edit.rooms ?? ''} onChange={(e) => setEdit({ ...edit, rooms: Number(e.target.value) })} /></Field>
              </>
            ) : (
              <Field label={t('asset.url')}><input className="field" placeholder="https://" value={edit.url ?? ''} onChange={(e) => setEdit({ ...edit, url: e.target.value })} /></Field>
            )}
          </div>
        </Modal>
      )}
    </>
  );
}
