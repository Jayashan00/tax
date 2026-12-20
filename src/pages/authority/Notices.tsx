import { useMemo, useState } from 'react';
import { Megaphone, Send } from 'lucide-react';
import { NoticeModal } from '@/components/gov';
import { Badge, Button, DataTable, EmptyState, Field, PageHeader, Panel, SearchInput } from '@/components/ui';
import { useI18n } from '@/i18n';
import { useGov } from '@/lib/analytics';
import { noticeText } from '@/lib/hooks';
import { useStore } from '@/store/store';
import { NOTICE_TONE } from '../taxpayer/Notices';

type Audience = 'one' | 'digital' | 'hotel' | 'all' | 'nonfilers' | 'overdue';

export default function Notices() {
  const i18n = useI18n();
  const { t, dateTime } = i18n;
  const g = useGov();
  const notices = useStore((s) => s.notices);
  const [audience, setAudience] = useState<Audience>('nonfilers');
  const [one, setOne] = useState(g.active[0]?.id ?? '');
  const [compose, setCompose] = useState(false);
  const [q, setQ] = useState('');

  const recipients = useMemo(() => {
    switch (audience) {
      case 'one': return [one];
      case 'digital': case 'hotel': return g.active.filter((x) => x.sector === audience).map((x) => x.id);
      case 'all': return g.active.map((x) => x.id);
      case 'nonfilers': return g.profiles.filter((p) => p.missed.length && p.tp.status === 'active').map((p) => p.tp.id);
      case 'overdue': return g.profiles.filter((p) => p.overdue > 0).map((p) => p.tp.id);
    }
  }, [audience, one, g.active, g.profiles]);
  const sent = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return [...notices].sort((a, b) => b.at.localeCompare(a.at)).filter((n) => !needle || `${g.tpMap.get(n.taxpayerId)?.name} ${noticeText(n, i18n).subject}`.toLowerCase().includes(needle));
  }, [notices, q, g.tpMap, i18n]);
  const readRate = notices.length ? notices.filter((n) => n.read).length / notices.length : 0;

  return (
    <>
      <PageHeader title={t('nav.notices')} sub={t('gntc.sub')} />
      <div className="grid items-start gap-5 xl:grid-cols-[22rem_1fr]">
        <Panel title={t('gntc.compose')}>
          <div className="space-y-4">
            <Field label={t('gntc.audience')}>
              <select className="field" value={audience} onChange={(e) => setAudience(e.target.value as Audience)}>
                {(['nonfilers', 'overdue', 'digital', 'hotel', 'all', 'one'] as Audience[]).map((a) => <option key={a} value={a}>{t(`gntc.aud.${a}`)}</option>)}
              </select>
            </Field>
            {audience === 'one' && (
              <Field label={t('c.taxpayer')}>
                <select className="field" value={one} onChange={(e) => setOne(e.target.value)}>{g.active.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select>
              </Field>
            )}
            <p className="rounded-md bg-surface-2 px-3 py-2.5 text-sm"><b className="text-lg tabular-nums">{recipients.length}</b> {t('ncomp.recipients')}</p>
            <Button className="w-full" icon={Send} disabled={!recipients.length} onClick={() => setCompose(true)}>{t('gntc.write')}</Button>
          </div>
          <dl className="mt-5 grid grid-cols-2 gap-4 border-t border-line pt-4 text-sm">
            <div><dt className="text-muted">{t('gntc.total')}</dt><dd className="text-xl font-bold tabular-nums">{notices.length}</dd></div>
            <div><dt className="text-muted">{t('gntc.readRate')}</dt><dd className="text-xl font-bold tabular-nums">{i18n.pct(readRate)}</dd></div>
          </dl>
        </Panel>

        <Panel title={t('gntc.sent')} actions={<SearchInput value={q} onChange={setQ} placeholder={t('gntc.search')} />} flush>
          <DataTable rows={sent} rowId={(n) => n.id} pageSize={12} empty={<EmptyState icon={Megaphone} title={t('ntc.empty')} />}
            columns={[
              { id: 'to', header: t('gntc.to'), cell: (n) => <span className="font-bold">{g.tpMap.get(n.taxpayerId)?.name}</span> },
              { id: 'type', header: t('c.type'), cell: (n) => <Badge tone={NOTICE_TONE[n.type]}>{t(`ntype.${n.type}`)}</Badge> },
              { id: 'subject', header: t('sup.subject'), cell: (n) => <span className="line-clamp-1 max-w-sm">{noticeText(n, i18n).subject}</span> },
              { id: 'at', header: t('c.date'), sort: (n) => n.at, cell: (n) => dateTime(n.at) },
              { id: 'read', header: t('c.status'), cell: (n) => <Badge tone={n.read ? 'good' : 'neutral'}>{t(n.read ? 'ntc.read' : 'ntc.unread')}</Badge> },
            ]} />
        </Panel>
      </div>
      {compose && <NoticeModal taxpayerIds={recipients} onClose={() => setCompose(false)} />}
    </>
  );
}
