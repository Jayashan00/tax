import { TicketDesk } from '@/components/TicketDesk';
import { PageHeader } from '@/components/ui';
import { useI18n } from '@/i18n';
import { useStore } from '@/store/store';

export default function Support() {
  const { t } = useI18n();
  const tickets = useStore((s) => s.tickets);
  return (
    <>
      <PageHeader title={t('nav.support')} sub={t('gsup.sub')} />
      <TicketDesk tickets={tickets} showTaxpayer />
    </>
  );
}
