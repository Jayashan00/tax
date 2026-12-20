import { useMemo, useState } from 'react';
import { Plus } from 'lucide-react';
import { TicketDesk } from '@/components/TicketDesk';
import { Button, Field, Modal, PageHeader } from '@/components/ui';
import { useI18n } from '@/i18n';
import { toast, useStore } from '@/store/store';
import type { TicketCategory } from '@/store/types';

const CATS: TicketCategory[] = ['general', 'objection', 'refund', 'technical'];

export default function Support() {
  const { t } = useI18n();
  const sid = useStore((s) => s.session?.id)!;
  const all = useStore((s) => s.tickets);
  const create = useStore((s) => s.createTicket);
  const tickets = useMemo(() => all.filter((x) => x.taxpayerId === sid), [all, sid]);
  const [open, setOpen] = useState(false);
  const [f, setF] = useState({ category: 'general' as TicketCategory, subject: '', text: '' });
  const ok = f.subject.trim().length > 3 && f.text.trim().length > 5;
  return (
    <>
      <PageHeader title={t('nav.support')} sub={t('sup.sub')} actions={<Button icon={Plus} onClick={() => setOpen(true)}>{t('sup.new')}</Button>} />
      <TicketDesk key={tickets.length} tickets={tickets} />
      {open && (
        <Modal title={t('sup.new')} onClose={() => setOpen(false)}
          footer={<><Button variant="ghost" onClick={() => setOpen(false)}>{t('c.cancel')}</Button><Button disabled={!ok} onClick={() => { create({ taxpayerId: sid, ...f }); toast(t('sup.created')); setOpen(false); setF({ category: 'general', subject: '', text: '' }); }}>{t('sup.submit')}</Button></>}>
          <div className="space-y-4">
            <Field label={t('sup.category')}>
              <select className="field" value={f.category} onChange={(e) => setF({ ...f, category: e.target.value as TicketCategory })}>{CATS.map((c) => <option key={c} value={c}>{t(`tcat.${c}`)}</option>)}</select>
            </Field>
            <Field label={t('sup.subject')}><input className="field" value={f.subject} onChange={(e) => setF({ ...f, subject: e.target.value })} /></Field>
            <Field label={t('sup.message')}><textarea className="field min-h-[130px]" value={f.text} onChange={(e) => setF({ ...f, text: e.target.value })} /></Field>
          </div>
        </Modal>
      )}
    </>
  );
}
