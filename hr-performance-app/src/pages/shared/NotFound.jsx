import { Link } from 'react-router-dom';
import { useLanguage } from '../../contexts/LanguageContext';
import '../Pages.css';

export function NotFound() {
  const { t } = useLanguage();

  return (
    <div className="page">
      <div className="card" style={{ textAlign: 'center', padding: '48px 24px' }}>
        <div style={{ fontSize: '4rem', marginBottom: '16px' }}>404</div>
        <h1 style={{ marginBottom: '16px' }}>
          {t('pages.notFound.title') || 'Page Not Found'}
        </h1>
        <p style={{ color: '#666', marginBottom: '24px' }}>
          {t('pages.notFound.message') || 'The page you are looking for does not exist or has been moved.'}
        </p>
        <div style={{ display: 'flex', gap: '12px', justifyContent: 'center' }}>
          <Link to="/my-reviews" className="btn btn-primary">
            {t('pages.notFound.goHome') || 'Go to My Reviews'}
          </Link>
          <Link to="/" className="btn btn-secondary">
            {t('pages.notFound.dashboard') || 'Dashboard'}
          </Link>
        </div>
      </div>
    </div>
  );
}
