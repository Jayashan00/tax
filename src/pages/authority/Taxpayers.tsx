import { useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Check, Download, FileText, UserPlus, X } from 'lucide-react';
import { RiskMeter } from '@/components/gov';
import { SectorBadge } from '@/components/shared';
import { Button, DataTable, EmptyState, Field, KeyVal, Modal, PageHeader, Panel, SearchInput, StatusBadge, Tabs } from '@/components/ui';
import { useI18n } from '@/i18n';
import { useGov } from '@/lib/analytics';
import { downloadCsv } from '@/lib/csv';
import { DISTRICT_PROVINCE, PROVINCES } from '@/lib/ref';
import { toast, useStore } from '@/store/store';

type Tab = 'registered' | 'pending' | 'rejected';

export default function Taxpayers() {
  const { t, short, country, ago } = useI18n();
  const navigate = useNavigate();
  const [sp, setSp] = useSearchParams();
  const g = useGov();
  const assets = useStore((s) => s.assets);
  const docs = useStore((s) => s.docs);
  const decide = useStore((s) => s.decideTaxpayer);
  const tab = (sp.get('tab') as Tab) || 'registered';
  const [q, setQ] = useState('');
  const [sector, setSector] = useState('all');
  const [risk, setRisk] = useState('all');
  const province = sp.get('province') ?? 'all';
  const [reject, setReject] = useState<string | null>(null);
  const [note, setNote] = useState('');
  const set = (k: string, v: string) => { const n = new URLSearchParams(sp); v === 'all' || !v ? n.delete(k) : n.set(k, v); setSp(n, { replace: true }); };

  const rows = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return g.profiles.filter((p) => {
      if (sector !== 'all' && p.tp.sector !== sector) return false;
      if (risk !== 'all' && p.risk.level !== risk) return false;
      if (province !== 'all' && !assets.some((a) => a.taxpayerId === p.tp.id && a.district && DISTRICT_PROVINCE[a.district] === province)) return false;
      return !needle || `${p.tp.name} ${p.tp.tin} ${p.tp.email}`.toLowerCase().includes(needle);
    });
  }, [g.profiles, q, sector, risk, province, assets]);
  const pending = g.taxpayers.filter((x) => x.status === 'pending');
  const rejected = g.taxpayers.filter((x) => x.status === 'rejected');
  const place = (p: (typeof rows)[number]['tp']) => (p.sector === 'hotel' ? t(`dist.${p.district}`) : country(p.country));

  const exportCsv = () =>
    downloadCsv('taxpayers.csv', [
      [t('c.name'), t('c.tin'), t('c.sector'), t('c.type'), t('tps.location'), t('tps.paid12'), t('tpd.kpi.outstanding'), t('tps.risk'), t('c.status')],
      ...rows.map((p) => [p.tp.name, p.tp.tin, t(`sector.${p.tp.sector}`), t(`${p.tp.sector === 'hotel' ? 'htype' : 'dtype'}.${p.tp.subType}`), place(p.tp), p.paid, p.outstanding, p.risk.score, t(`st.${p.tp.status}`)]),
    ]);

  return (
    <>
      <PageHeader title={t('nav.taxpayers')} sub={t('tps.sub')} actions={<Button variant="secondary" icon={Download} onClick={exportCsv}>{t('c.exportCsv')}</Button>} />
      <Panel flush>
        <div className="px-5 pt-2">
          <Tabs value={tab} onChange={(v) => set('tab', v === 'registered' ? 'all' : v)} tabs={[{ id: 'registered', label: t('tps.tab.registered'), count: g.profiles.length }, { id: 'pending', label: t('tps.tab.pending'), count: pending.length }, { id: 'rejected', label: t('tps.tab.rejected'), count: rejected.length }]} />
        </div>

        {tab === 'registered' && (
          <>
            <div className="flex flex-wrap items-center gap-2.5 border-b border-line px-5 py-3">
              <SearchInput value={q} onChange={setQ} placeholder={t('tps.search')} />
              <select className="field h-9 w-auto" value={sector} onChange={(e) => setSector(e.target.value)} aria-label={t('c.sector')}>
                <option value="all">{t('c.allSectors')}</option><option value="digital">{t('sector.digital')}</option><option value="hotel">{t('sector.hotel')}</option>
              </select>
              <select className="field h-9 w-auto" value={risk} onChange={(e) => setRisk(e.target.value)} aria-label={t('tps.risk')}>
                <option value="all">{t('tps.anyRisk')}</option>{['high', 'medium', 'low'].map((r) => <option key={r} value={r}>{t(`risk.${r}`)}</option>)}
              </select>
              <select className="field h-9 w-auto" value={province} onChange={(e) => set('province', e.target.value)} aria-label={t('c.province')}>
                <option value="all">{t('tps.anyProvince')}</option>{PROVINCES.map((p) => <option key={p} value={p}>{t(`prov.${p}`)}</option>)}
              </select>
            </div>
            <DataTable rows={rows} rowId={(p) => p.tp.id} onRowClick={(p) => navigate(`/gov/taxpayers/${p.tp.id}`)} pageSize={12} initialSort={{ id: 'paid', dir: 'desc' }}
              columns={[
                { id: 'name', header: t('c.taxpayer'), sort: (p) => p.tp.name, cell: (p) => <><span className="block font-bold">{p.tp.name}</span><span className="text-[13px] tabular-nums text-muted">{t('c.tin')} {p.tp.tin}</span></> },
                { id: 'sector', header: t('c.sector'), cell: (p) => <SectorBadge sector={p.tp.sector} /> },
                { id: 'loc', header: t('tps.location'), cell: (p) => <><span className="block">{place(p.tp)}</span><span className="text-[13px] text-muted">{t(`${p.tp.sector === 'hotel' ? 'htype' : 'dtype'}.${p.tp.subType}`)}</span></> },
                { id: 'paid', header: t('tps.paid12'), align: 'right', sort: (p) => p.paid, cell: (p) => <span className="font-semibold">{short(p.paid)}</span> },
                { id: 'out', header: t('tpd.kpi.outstanding'), align: 'right', sort: (p) => p.outstanding, cell: (p) => (p.outstanding > 0 ? <span className={p.overdue > 0 ? 'font-semibold text-critical-ink' : ''}>{short(p.outstanding)}</span> : '—') },
                { id: 'risk', header: t('tps.risk'), sort: (p) => p.risk.score, cell: (p) => <RiskMeter score={p.risk.score} level={p.risk.level} /> },
                { id: 'status', header: t('c.status'), cell: (p) => <StatusBadge status={p.tp.status} /> },
              ]} />
          </>
        )}

        {tab === 'pending' && (pending.length === 0 ? <EmptyState icon={UserPlus} title={t('tps.pending.empty')} /> : (
          <ul className="divide-y divide-line">
            {pending.map((p) => {
              const a = assets.find((x) => x.taxpayerId === p.id);
              const nd = docs.filter((x) => x.taxpayerId === p.id).length;
              return (
                <li key={p.id} className="grid gap-4 px-5 py-5 lg:grid-cols-[1fr_auto]">
                  <div>
                    <div className="flex flex-wrap items-center gap-2.5"><h3 className="text-base">{p.name}</h3><SectorBadge sector={p.sector} /><span className="text-[13px] text-muted">{t('tps.applied', { when: ago(p.registeredOn) })}</span></div>
                    <div className="mt-3"><KeyVal cols={3} items={[
                      [t('c.type'), t(`${p.sector === 'hotel' ? 'htype' : 'dtype'}.${p.subType}`)],
                      [t('tps.location'), place(p)],
                      [t(p.sector === 'hotel' ? 'asset.property' : 'asset.platform'), a ? `${a.name}${a.rooms ? ` — ${t('file.rooms', { n: a.rooms })}` : ''}` : '—'],
                      [t('reg.contactName'), p.contactName], [t('c.email'), p.email],
                      [t('nav.documents'), <span className="inline-flex items-center gap-1.5"><FileText className="h-4 w-4 text-muted" />{nd}</span>],
                    ]} /></div>
                  </div>
                  <div className="flex items-start gap-2">
                    <Button variant="secondary" icon={X} onClick={() => { setReject(p.id); setNote(''); }}>{t('rev.reject')}</Button>
                    <Button icon={Check} onClick={() => { decide(p.id, true); toast(t('tps.approved', { name: p.name })); }}>{t('rev.approve')}</Button>
                  </div>
                </li>
              );
            })}
          </ul>
        ))}

        {tab === 'rejected' && (rejected.length === 0 ? <EmptyState title={t('tps.rejected.empty')} /> : (
          <ul className="divide-y divide-line">
            {rejected.map((p) => (
              <li key={p.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
                <div><p className="font-bold">{p.name}</p><p className="text-sm text-muted">{p.note ?? '—'}</p></div>
                <Button variant="secondary" size="sm" onClick={() => { decide(p.id, true); toast(t('tps.approved', { name: p.name })); }}>{t('tps.approveAnyway')}</Button>
              </li>
            ))}
          </ul>
        ))}
      </Panel>

      {reject && (
        <Modal title={t('tps.reject.title')} onClose={() => setReject(null)}
          footer={<><Button variant="ghost" onClick={() => setReject(null)}>{t('c.cancel')}</Button><Button variant="danger" disabled={note.trim().length < 8} onClick={() => { decide(reject, false, note.trim()); toast(t('tps.rejectedToast'), 'info'); setReject(null); }}>{t('rev.confirmReject')}</Button></>}>
          <Field label={t('rev.rejectReason')} hint={t('rev.noteHint')}><textarea className="field min-h-[110px]" autoFocus value={note} onChange={(e) => setNote(e.target.value)} /></Field>
        </Modal>
      )}
    </>
  );
}
