import { useLanguage } from '../../../../contexts/LanguageContext';

export function EditSessionModal({
  isOpen,
  session,
  editForm,
  setEditForm,
  isSaving,
  onSave,
  onClose,
}) {
  const { t } = useLanguage();

  if (!isOpen) return null;

  return (
    <div
      className="modal-overlay"
      onClick={onClose}
      onKeyDown={(e) => e.key === 'Escape' && onClose()}
      role="button"
      tabIndex={-1}
      aria-label="Close modal"
    >
      {/* eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions */}
      <div
        className="modal"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="edit-session-title"
        style={{ maxWidth: 500 }}
      >
        <div className="modal-header">
          <h2 id="edit-session-title">{t('pages.calibration.session.editSession') || 'Edit Session'}</h2>
          <button
            className="modal-close"
            onClick={onClose}
            aria-label="Close"
          >
            &times;
          </button>
        </div>
        <div className="modal-body">
          <div className="form-group">
            <label htmlFor="sessionName">
              {t('pages.calibration.session.sessionName') || 'Session Name'}
            </label>
            <input
              id="sessionName"
              type="text"
              value={editForm.name}
              onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
              disabled={session.status === 'IN_PROGRESS'}
              className="form-control"
            />
            {session.status === 'IN_PROGRESS' && (
              <small className="form-hint" style={{ color: '#666' }}>
                {t('pages.calibration.session.nameLockedHint') || 'Name cannot be changed for in-progress sessions'}
              </small>
            )}
          </div>

          {session.status !== 'IN_PROGRESS' && (
            <div className="form-group">
              <label>{t('pages.calibration.targetDistribution') || 'Target Distribution'}</label>
              <div style={{ display: 'flex', gap: 12, marginTop: 8 }}>
                <div style={{ flex: 1 }}>
                  <label className="form-label-small">{t('pages.calibration.distribution.topTalent') || 'Top Talent %'}</label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={editForm.targetDistribution?.topTalent || 0}
                    onChange={(e) => setEditForm({
                      ...editForm,
                      targetDistribution: {
                        ...editForm.targetDistribution,
                        topTalent: parseInt(e.target.value) || 0
                      }
                    })}
                    className="form-control"
                  />
                </div>
                <div style={{ flex: 1 }}>
                  <label className="form-label-small">{t('pages.calibration.distribution.solid') || 'Solid %'}</label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={editForm.targetDistribution?.solid || 0}
                    onChange={(e) => setEditForm({
                      ...editForm,
                      targetDistribution: {
                        ...editForm.targetDistribution,
                        solid: parseInt(e.target.value) || 0
                      }
                    })}
                    className="form-control"
                  />
                </div>
                <div style={{ flex: 1 }}>
                  <label className="form-label-small">{t('pages.calibration.distribution.concern') || 'Concern %'}</label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={editForm.targetDistribution?.concern || 0}
                    onChange={(e) => setEditForm({
                      ...editForm,
                      targetDistribution: {
                        ...editForm.targetDistribution,
                        concern: parseInt(e.target.value) || 0
                      }
                    })}
                    className="form-control"
                  />
                </div>
              </div>
            </div>
          )}

          <div className="form-group">
            <label htmlFor="sessionNotes">
              {t('pages.calibration.session.sessionNotes') || 'Notes'}
            </label>
            <textarea
              id="sessionNotes"
              value={editForm.notes}
              onChange={(e) => setEditForm({ ...editForm, notes: e.target.value })}
              placeholder={t('pages.calibration.session.notesPlaceholder') || 'Add session notes, observations, or decisions...'}
              className="form-control"
              rows={4}
            />
          </div>
        </div>
        <div className="modal-footer">
          <button
            className="btn btn-secondary"
            onClick={onClose}
          >
            {t('common.cancel')}
          </button>
          <button
            className="btn btn-primary"
            onClick={onSave}
            disabled={isSaving}
          >
            {isSaving ? (
              <span className="loading-spinner-small" />
            ) : (
              t('common.save')
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
