import { Link } from 'react-router-dom';
import { useLanguage } from '../../../../contexts/LanguageContext';
import { getStatusColor, toCamelCase } from '../utils/calibrationHelpers';

export function SessionHeader({
  session,
  canStart,
  canComplete,
  isStarting,
  isCompleting,
  onStartSession,
  onCompleteSession,
  onOpenEditModal,
}) {
  const { t } = useLanguage();

  return (
    <div className="page-header">
      <div className="header-left">
        <Link to="/calibration" className="back-link">
          <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor">
            <path d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z" />
          </svg>
        </Link>
        <div>
          <h1 className="page-title">{session.name}</h1>
          <p className="page-subtitle">
            {session.year} • {session.businessUnit?.name || (t(`pages.calibration.scope.${toCamelCase(session.scope)}`) || session.scope)}
            {session.itemCount > 0 && ` • ${session.itemCount} ${t('pages.calibration.session.totalEmployees')}`}
          </p>
        </div>
      </div>
      <div className="header-actions">
        <span
          className="status-badge large"
          style={{
            backgroundColor: `${getStatusColor(session.status)}15`,
            color: getStatusColor(session.status),
            borderColor: getStatusColor(session.status),
          }}
        >
          {t(`pages.calibration.status.${toCamelCase(session.status)}`) || session.status}
        </span>

        {['DRAFT', 'SCHEDULED', 'IN_PROGRESS'].includes(session.status) && (
          <button
            className="btn btn-secondary"
            onClick={onOpenEditModal}
          >
            <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" style={{ marginRight: 8 }}>
              <path d="M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04c.39-.39.39-1.02 0-1.41l-2.34-2.34c-.39-.39-1.02-.39-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z" />
            </svg>
            {t('common.edit')}
          </button>
        )}

        {canStart && (
          <button
            className="btn btn-primary"
            onClick={onStartSession}
            disabled={isStarting}
          >
            {isStarting ? (
              <span className="loading-spinner-small" />
            ) : (
              <>
                <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" style={{ marginRight: 8 }}>
                  <path d="M8 5v14l11-7z" />
                </svg>
                {t('pages.calibration.actions.start')}
              </>
            )}
          </button>
        )}

        {canComplete && (
          <button
            className="btn btn-primary"
            onClick={onCompleteSession}
            disabled={isCompleting}
          >
            {isCompleting ? (
              <span className="loading-spinner-small" />
            ) : (
              <>
                <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" style={{ marginRight: 8 }}>
                  <path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z" />
                </svg>
                {t('pages.calibration.actions.complete')}
              </>
            )}
          </button>
        )}

        {session.status === 'COMPLETED' && (
          <Link
            to={`/calibration/${session.id}/report`}
            className="btn btn-secondary"
          >
            <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" style={{ marginRight: 8 }}>
              <path d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zM9 17H7v-7h2v7zm4 0h-2V7h2v10zm4 0h-2v-4h2v4z" />
            </svg>
            {t('pages.calibration.actions.exportReport')}
          </Link>
        )}
      </div>
    </div>
  );
}
