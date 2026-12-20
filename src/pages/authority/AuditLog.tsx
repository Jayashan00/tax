import { useMemo, useState } from 'react';
import { Download } from 'lucide-react';
import { Badge, Button, DataTable, PageHeader, Panel, SearchInput, Seg } from '@/components/ui';
import { useI18n } from '@/i18n';
import { downloadCsv } from '@/lib/csv';
import { useStore } from '@/store/store';

export default function AuditLog() {
  const { t, dateTime, money } = useI18n();
  const log = useStore((s) => s.log);
  const [role, setRole] = useState<'all' | 'officer' | 'taxpayer'>('all');
  const [q, setQ] = useState('');
  const rows = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return log.filter((e) => (role === 'all' || e.role === role) && (!needle || `${e.actor} ${e.target} ${t(`log.${e.action}`)}`.toLowerCase().includes(needle)));
  }, [log, role, q, t]);
  const detail = (e: (typeof log)[number]) => (e.action === 'payment_made' && e.detail ? money(Number(e.detail)) : e.detail ?? '');
  return (
    <>
      <PageHeader title={t('nav.log')} sub={t('log.sub')}
        actions={<Button variant="secondary" icon={Download} onClick={() => downloadCsv('activity-log.csv', [[t('c.date'), t('log.actor'), t('log.role'), t('log.action'), t('log.target'), t('log.detail')], ...rows.map((e) => [e.at, e.actor, e.role, t(`log.${e.action}`), e.target, detail(e)])])}>{t('c.exportCsv')}</Button>} />
      <Panel flush>
        <div className="flex flex-wrap items-center gap-2.5 border-b border-line px-5 py-3">
          <SearchInput value={q} onChange={setQ} placeholder={t('log.search')} />
          <Seg value={role} onChange={setRole} options={[{ value: 'all', label: t('c.all') }, { value: 'officer', label: t('log.officers') }, { value: 'taxpayer', label: t('log.taxpayers') }]} />
        </div>
        <DataTable rows={rows} rowId={(e) => e.id} pageSize={15}
          columns={[
            { id: 'at', header: t('c.date'), sort: (e) => e.at, cell: (e) => <span className="whitespace-nowrap tabular-nums text-muted">{dateTime(e.at)}</span> },
            { id: 'actor', header: t('log.actor'), cell: (e) => <span className="font-bold">{e.actor}</span> },
            { id: 'role', header: t('log.role'), cell: (e) => <Badge tone={e.role === 'officer' ? 'brand' : e.role === 'taxpayer' ? 'accent' : 'neutral'}>{t(`log.role.${e.role}`)}</Badge> },
            { id: 'action', header: t('log.action'), cell: (e) => t(`log.${e.action}`) },
            { id: 'target', header: t('log.target'), cell: (e) => <span className="font-semibold tabular-nums">{e.target}</span> },
            { id: 'detail', header: t('log.detail'), cell: (e) => <span className="text-muted">{detail(e)}</span> },
          ]} />
      </Panel>
    </>
  );
}
