import { useLanguage } from '../../../../contexts/LanguageContext';

export function SessionDraftState({ isStarting, onStartSession }) {
  const { t } = useLanguage();

  return (
    <div className="card" style={{ textAlign: 'center', padding: 48 }}>
      <svg viewBox="0 0 24 24" width="64" height="64" fill="#004A91" style={{ marginBottom: 16 }}>
        <path d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm-7 3c1.93 0 3.5 1.57 3.5 3.5S13.93 13 12 13s-3.5-1.57-3.5-3.5S10.07 6 12 6zm7 13H5v-.23c0-.62.28-1.2.76-1.58C7.47 15.82 9.64 15 12 15s4.53.82 6.24 2.19c.48.38.76.97.76 1.58V19z" />
      </svg>
      <h2>{t('pages.calibration.readyToStart') || 'Ready to Start Calibration'}</h2>
      <p style={{ color: '#666', maxWidth: 500, margin: '16px auto' }}>
        {t('pages.calibration.readyToStartDesc') || 'Starting the calibration will snapshot all end-year review scores for the selected scope. You can then review and adjust ratings as needed.'}
      </p>
      <button
        className="btn btn-primary btn-large"
        onClick={onStartSession}
        disabled={isStarting}
        style={{ marginTop: 16 }}
      >
        {isStarting ? (
          <span className="loading-spinner-small" />
        ) : (
          <>
            <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" style={{ marginRight: 8 }}>
              <path d="M8 5v14l11-7z" />
            </svg>
            {t('pages.calibration.actions.start')}
          </>
        )}
      </button>
    </div>
  );
}
