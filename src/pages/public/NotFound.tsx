import { Link } from 'react-router-dom';
import { PublicBar } from '@/components/Shell';
import { Button } from '@/components/ui';
import { useI18n } from '@/i18n';

export default function NotFound() {
  const { t } = useI18n();
  return (
    <div className="page-in min-h-screen">
      <PublicBar />
      <div className="mx-auto max-w-[560px] px-4 py-24 text-center">
        <p className="display text-7xl font-extrabold text-brand">404</p>
        <h1 className="mt-4 text-2xl">{t('nf.title')}</h1>
        <p className="mt-2 text-muted">{t('nf.text')}</p>
        <Link to="/" className="mt-7 inline-block"><Button>{t('c.backHome')}</Button></Link>
      </div>
    </div>
  );
}
