import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCheck, Inbox } from 'lucide-react';
import { Badge, Button, EmptyState, PageHeader, Seg, cx } from '@/components/ui';
import type { Tone } from '@/components/ui';
import { useI18n } from '@/i18n';
import { noticeText, useTaxpayerData } from '@/lib/hooks';
import { balance, needsAction } from '@/lib/tax';
import { useStore } from '@/store/store';

export const NOTICE_TONE: Record<string, Tone> = { reminder: 'accent', penalty: 'critical', audit: 'serious', info: 'neutral', amendment: 'warn', approval: 'good', registration: 'brand' };

export default function Notices() {
  const i18n = useI18n();
  const { t, dateTime, ago } = i18n;
  const sid = useStore((s) => s.session?.id)!;
  const mark = useStore((s) => s.markNotice);
  const markAll = useStore((s) => s.markAllNotices);
  const d = useTaxpayerData(sid);
  const [filter, setFilter] = useState<'all' | 'unread'>('all');
  const [openId, setOpenId] = useState<string | null>(null);
  const list = filter === 'unread' ? d.notices.filter((n) => !n.read || n.id === openId) : d.notices;
  const current = d.notices.find((n) => n.id === openId) ?? null;
  const related = current?.relatedId ? d.returns.find((r) => r.id === current.relatedId) : undefined;
  const text = current && noticeText(current, i18n);

  return (
    <>
      <PageHeader title={t('nav.notices')} sub={t('ntc.sub')}
        actions={<><Seg value={filter} onChange={setFilter} options={[{ value: 'all', label: t('c.all') }, { value: 'unread', label: t('ntc.unread') }]} /><Button variant="secondary" icon={CheckCheck} onClick={() => markAll(sid)}>{t('ntc.markAll')}</Button></>} />
      <div className="grid gap-5 lg:grid-cols-[24rem_1fr]">
        <div className={cx('overflow-hidden rounded-lg border border-line bg-surface', current && 'hidden lg:block')}>
          {list.length === 0 ? <EmptyState icon={Inbox} title={t('ntc.empty')} /> : (
            <ul className="max-h-[70vh] divide-y divide-line overflow-y-auto">
              {list.map((n) => (
                <li key={n.id}>
                  <button type="button" onClick={() => { setOpenId(n.id); mark(n.id); }} className={cx('flex w-full gap-3 px-4 py-3.5 text-left transition hover:bg-surface-2/70', openId === n.id && 'bg-brand-soft/60')}>
                    <span className={cx('mt-1.5 h-2 w-2 shrink-0 rounded-full', n.read ? 'bg-transparent' : 'bg-accent')} />
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center justify-between gap-2"><Badge tone={NOTICE_TONE[n.type]}>{t(`ntype.${n.type}`)}</Badge><span className="shrink-0 text-xs text-muted">{ago(n.at)}</span></span>
                      <span className={cx('mt-1.5 block text-sm leading-snug', !n.read && 'font-bold')}>{noticeText(n, i18n).subject}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className={cx('rounded-lg border border-line bg-surface', !current && 'hidden lg:block')}>
          {!current || !text ? <EmptyState icon={Inbox} title={t('ntc.pick')} /> : (
            <article className="p-6">
              <button type="button" className="link mb-4 text-sm lg:hidden" onClick={() => setOpenId(null)}>{t('c.back')}</button>
              <Badge tone={NOTICE_TONE[current.type]}>{t(`ntype.${current.type}`)}</Badge>
              <h2 className="mt-3 text-xl leading-snug">{text.subject}</h2>
              <p className="mt-1 text-[13px] text-muted">{t('ntc.from', { name: current.from })} — {dateTime(current.at)}</p>
              <p className="mt-5 max-w-[68ch] whitespace-pre-wrap leading-relaxed">{text.body}</p>
              <div className="mt-6 flex flex-wrap gap-2">
                {related && needsAction(related) && <Link to={`/app/file/${related.id}`}><Button>{t('ret.amend')}</Button></Link>}
                {related && !needsAction(related) && balance(related) > 0 && <Link to={`/app/payments?pay=${related.id}`}><Button>{t('c.payNow')}</Button></Link>}
                {related && <Link to={`/app/returns/${related.id}`}><Button variant="secondary">{t('file.done.view')}</Button></Link>}
                {current.templ === 'due_soon' && <Link to={`/app/file?period=${current.params?.period}`}><Button>{t('tpd.fileNow')}</Button></Link>}
                <Button variant="ghost" onClick={() => mark(current.id, false)}>{t('ntc.markUnread')}</Button>
              </div>
            </article>
          )}
        </div>
      </div>
    </>
  );
}
