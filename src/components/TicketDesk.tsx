import { useState } from 'react';
import { LifeBuoy } from 'lucide-react';
import { useI18n } from '@/i18n';
import { useStore } from '@/store/store';
import type { Ticket, TicketStatus } from '@/store/types';
import { TicketThread } from './shared';
import { EmptyState, Seg, StatusBadge, cx } from './ui';

/** Ticket list + conversation, used by taxpayers and by the authority. */
export function TicketDesk({ tickets, showTaxpayer }: { tickets: Ticket[]; showTaxpayer?: boolean }) {
  const { t, ago } = useI18n();
  const taxpayers = useStore((s) => s.taxpayers);
  const [filter, setFilter] = useState<'all' | TicketStatus>('all');
  const [openId, setOpenId] = useState<string | null>(tickets[0]?.id ?? null);
  const list = tickets.filter((x) => filter === 'all' || x.status === filter);
  const current = tickets.find((x) => x.id === openId);
  return (
    <div className="grid gap-5 lg:grid-cols-[23rem_1fr]">
      <div className="overflow-hidden rounded-lg border border-line bg-surface">
        <div className="border-b border-line p-3">
          <Seg value={filter} onChange={setFilter} options={[{ value: 'all', label: t('c.all') }, ...(['open', 'in_progress', 'resolved'] as const).map((s) => ({ value: s, label: t(`st.${s}`) }))]} />
        </div>
        {list.length === 0 ? <EmptyState icon={LifeBuoy} title={t('sup.empty')} /> : (
          <ul className="max-h-[68vh] divide-y divide-line overflow-y-auto">
            {list.map((x) => (
              <li key={x.id}>
                <button type="button" onClick={() => setOpenId(x.id)} className={cx('block w-full px-4 py-3.5 text-left transition hover:bg-surface-2/70', openId === x.id && 'bg-brand-soft/60')}>
                  <span className="flex items-center justify-between gap-2"><StatusBadge status={x.status} /><span className="text-xs text-muted">{ago(x.messages[x.messages.length - 1].at)}</span></span>
                  <span className="mt-1.5 block text-sm font-bold leading-snug">{x.subject}</span>
                  <span className="mt-0.5 block truncate text-[13px] text-muted">{showTaxpayer ? taxpayers.find((p) => p.id === x.taxpayerId)?.name : t(`tcat.${x.category}`)}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
      <div className="rounded-lg border border-line bg-surface p-5">
        {current ? (
          <>
            <h2 className="mb-1 text-lg leading-snug">{current.subject}</h2>
            {showTaxpayer && <p className="mb-3 text-sm text-muted">{taxpayers.find((p) => p.id === current.taxpayerId)?.name}</p>}
            <TicketThread ticket={current} />
          </>
        ) : <EmptyState icon={LifeBuoy} title={t('sup.pick')} />}
      </div>
    </div>
  );
}
