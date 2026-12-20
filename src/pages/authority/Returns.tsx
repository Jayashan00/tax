import { useMemo, useState } from 'react';
import { CheckCheck, Download, FileCheck2 } from 'lucide-react';
import { ReturnDrawer } from '@/components/gov';
import { SectorBadge } from '@/components/shared';
import { Badge, Button, DataTable, EmptyState, PageHeader, Panel, SearchInput, StatusBadge, Tabs } from '@/components/ui';
import { useI18n } from '@/i18n';
import { useGov } from '@/lib/analytics';
import { downloadCsv } from '@/lib/csv';
import { payStatusOf } from '@/lib/hooks';
import { filedLate, isFiled, isOverdue } from '@/lib/tax';
import { toast, useStore } from '@/store/store';
import type { TaxReturn } from '@/store/types';

type Tab = 'submitted' | 'amend_requested' | 'approved' | 'rejected' | 'all';

export default function Returns() {
  const { t, money, period, periodShort, ago, pct } = useI18n();
  const g = useGov();
  const review = useStore((s) => s.reviewReturn);
  const [tab, setTab] = useState<Tab>('submitted');
  const [q, setQ] = useState('');
  const [sector, setSector] = useState('all');
  const [per, setPer] = useState('all');
  const [openId, setOpenId] = useState<string | null>(null);
  const [picked, setPicked] = useState<Set<string>>(new Set());

  const filed = useMemo(() => g.returns.filter(isFiled), [g.returns]);
  // change in declared revenue against the taxpayer's previous filed period
  const variance = useMemo(() => {
    const m = new Map<string, number>();
    for (const [, list] of g.byTp) {
      const s = list.filter(isFiled).sort((a, b) => a.period.localeCompare(b.period));
      s.forEach((r, i) => i > 0 && s[i - 1].gross > 0 && m.set(r.id, (r.gross - s[i - 1].gross) / s[i - 1].gross));
    }
    return m;
  }, [g.byTp]);
  const rows = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return filed.filter((r) => {
      if (tab !== 'all' && r.status !== tab) return false;
      if (sector !== 'all' && r.sector !== sector) return false;
      if (per !== 'all' && r.period !== per) return false;
      return !needle || `${r.ref} ${g.tpMap.get(r.taxpayerId)?.name}`.toLowerCase().includes(needle);
    });
  }, [filed, tab, sector, per, q, g.tpMap]);
  const count = (s: Tab) => (s === 'all' ? filed.length : filed.filter((r) => r.status === s).length);
  const open = g.returns.find((r) => r.id === openId);
  const approveAll = () => {
    picked.forEach((id) => review(id, 'approved'));
    toast(t('rev.bulkDone', { n: picked.size }));
    setPicked(new Set());
  };
  const exportCsv = () =>
    downloadCsv('returns-review.csv', [
      [t('c.reference'), t('c.taxpayer'), t('c.sector'), t('c.period'), t('rep.gross'), t('calc.taxable'), t('c.taxDue'), t('calc.paid'), t('c.status')],
      ...rows.map((r: TaxReturn) => [r.ref, g.tpMap.get(r.taxpayerId)?.name, t(`sector.${r.sector}`), r.period, r.gross, r.taxable, r.totalDue, r.paid, t(`st.${r.status}`)]),
    ]);

  return (
    <>
      <PageHeader title={t('nav.review')} sub={t('rev.sub')} actions={<Button variant="secondary" icon={Download} onClick={exportCsv}>{t('c.exportCsv')}</Button>} />
      <Panel flush>
        <div className="px-5 pt-2">
          <Tabs value={tab} onChange={(v) => { setTab(v); setPicked(new Set()); }} tabs={(['submitted', 'amend_requested', 'approved', 'rejected', 'all'] as Tab[]).map((s) => ({ id: s, label: t(s === 'all' ? 'c.all' : `st.${s}`), count: count(s) }))} />
        </div>
        <div className="flex flex-wrap items-center gap-2.5 border-b border-line px-5 py-3">
          <SearchInput value={q} onChange={setQ} placeholder={t('rev.search')} />
          <select className="field h-9 w-auto" value={sector} onChange={(e) => setSector(e.target.value)} aria-label={t('c.sector')}>
            <option value="all">{t('c.allSectors')}</option><option value="digital">{t('sector.digital')}</option><option value="hotel">{t('sector.hotel')}</option>
          </select>
          <select className="field h-9 w-auto" value={per} onChange={(e) => setPer(e.target.value)} aria-label={t('c.period')}>
            <option value="all">{t('rev.anyPeriod')}</option>{[...g.periods].reverse().map((p) => <option key={p} value={p}>{period(p)}</option>)}
          </select>
          {picked.size > 0 && <Button size="sm" icon={CheckCheck} className="ml-auto" onClick={approveAll}>{t('rev.bulk', { n: picked.size })}</Button>}
        </div>
        <DataTable rows={rows} rowId={(r) => r.id} onRowClick={(r) => setOpenId(r.id)} pageSize={12} initialSort={{ id: 'filed', dir: 'desc' }}
          selected={tab === 'submitted' ? picked : undefined} onSelect={tab === 'submitted' ? setPicked : undefined}
          empty={<EmptyState icon={FileCheck2} title={t(tab === 'submitted' ? 'rev.empty' : 'c.noResults')} />}
          columns={[
            { id: 'tp', header: t('c.taxpayer'), sort: (r) => g.tpMap.get(r.taxpayerId)?.name ?? '', cell: (r) => <><span className="block font-bold">{g.tpMap.get(r.taxpayerId)?.name}</span><span className="text-[13px] tabular-nums text-muted">{r.ref}{r.version > 1 && ` — v${r.version}`}</span></> },
            { id: 'sector', header: t('c.sector'), cell: (r) => <SectorBadge sector={r.sector} /> },
            { id: 'period', header: t('c.period'), sort: (r) => r.period, cell: (r) => periodShort(r.period) },
            { id: 'due', header: t('c.taxDue'), align: 'right', sort: (r) => r.totalDue, cell: (r) => <b>{money(r.totalDue)}</b> },
            { id: 'var', header: t('rev.change'), align: 'right', sort: (r) => variance.get(r.id) ?? 0, cell: (r) => { const v = variance.get(r.id); return v === undefined ? '—' : <span className={Math.abs(v) > 0.3 ? 'font-bold text-serious-ink' : 'text-muted'}>{v > 0 ? '+' : '−'}{pct(Math.abs(v))}</span>; } },
            { id: 'filed', header: t('ret.filedOn'), sort: (r) => r.submittedAt ?? '', cell: (r) => <>{ago(r.submittedAt!)} {filedLate(r, g.rules) && <Badge tone="serious">{t('st.late')}</Badge>}</> },
            { id: 'status', header: t('c.status'), cell: (r) => <StatusBadge status={r.status} /> },
            { id: 'pay', header: t('c.payment'), cell: (r) => <StatusBadge status={payStatusOf(r, isOverdue(r, g.rules))} /> },
          ]} />
      </Panel>
      {open && <ReturnDrawer ret={open} onClose={() => setOpenId(null)} />}
    </>
  );
}
