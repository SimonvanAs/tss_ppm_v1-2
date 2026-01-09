import { useParams, Link } from 'react-router-dom';
import { useLanguage } from '../../../contexts/LanguageContext';
import { useCalibrationSession } from './hooks/useCalibrationSession';
import {
  SessionHeader,
  SessionDraftState,
  SessionContent,
  EditSessionModal,
  ConfirmationModal,
} from './components';
import '../../Pages.css';

export function CalibrationSession() {
  const { id } = useParams();
  const { t } = useLanguage();

  const {
    session,
    items,
    distribution,
    anomalies,
    comparison,
    isLoading,
    error,
    selectedCell,
    setSelectedCell,
    expandedItemId,
    activeTab,
    setActiveTab,
    isStarting,
    isCompleting,
    isEditModalOpen,
    editForm,
    setEditForm,
    isSaving,
    isEditable,
    canStart,
    canComplete,
    confirmModal,
    handleConfirmModalClose,
    handleStartSession,
    handleCompleteSession,
    handleAdjustItem,
    handleFlagItem,
    handleAnomalyClick,
    handleOpenEditModal,
    handleCloseEditModal,
    handleEditSession,
    handleExpandToggle,
  } = useCalibrationSession(id);

  if (isLoading) {
    return (
      <div className="page">
        <div className="loading-state">
          <div className="loading-spinner-small"></div>
          <p>{t('common.loading')}</p>
        </div>
      </div>
    );
  }

  if (!session) {
    return (
      <div className="page">
        <div className="error-state">
          <p>{t('pages.calibration.error')}</p>
          <Link to="/calibration" className="btn btn-primary">
            {t('common.goBack')}
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="page calibration-session-page">
      <SessionHeader
        session={session}
        canStart={canStart}
        canComplete={canComplete}
        isStarting={isStarting}
        isCompleting={isCompleting}
        onStartSession={handleStartSession}
        onCompleteSession={handleCompleteSession}
        onOpenEditModal={handleOpenEditModal}
      />

      {error && (
        <div className="card error-card" style={{ marginBottom: 16 }}>
          <p style={{ color: '#DC3545', margin: 0 }}>{error}</p>
        </div>
      )}

      {canStart && (
        <SessionDraftState
          isStarting={isStarting}
          onStartSession={handleStartSession}
        />
      )}

      {['IN_PROGRESS', 'PENDING_APPROVAL', 'COMPLETED'].includes(session.status) && (
        <SessionContent
          session={session}
          items={items}
          distribution={distribution}
          anomalies={anomalies}
          comparison={comparison}
          selectedCell={selectedCell}
          setSelectedCell={setSelectedCell}
          expandedItemId={expandedItemId}
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          isEditable={isEditable}
          onAnomalyClick={handleAnomalyClick}
          onExpandToggle={handleExpandToggle}
          onAdjust={handleAdjustItem}
          onFlag={handleFlagItem}
        />
      )}

      <EditSessionModal
        isOpen={isEditModalOpen}
        session={session}
        editForm={editForm}
        setEditForm={setEditForm}
        isSaving={isSaving}
        onSave={handleEditSession}
        onClose={handleCloseEditModal}
      />

      <ConfirmationModal
        isOpen={confirmModal.isOpen}
        title={t('pages.calibration.session.completeTitle') || 'Complete Calibration'}
        message={t('pages.calibration.session.completeConfirmation') || 'Are you sure you want to complete this calibration? All adjusted scores will be applied to the reviews.'}
        confirmLabel={t('pages.calibration.session.completeSession') || 'Complete Session'}
        isLoading={isCompleting}
        onConfirm={confirmModal.onConfirm}
        onClose={handleConfirmModalClose}
        variant="warning"
      />
    </div>
  );
}
