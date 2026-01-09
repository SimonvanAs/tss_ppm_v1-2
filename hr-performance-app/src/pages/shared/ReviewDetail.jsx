import { useParams, useNavigate } from 'react-router-dom';
import { useLanguage } from '../../contexts/LanguageContext';
import { ReviewProvider, useReview } from '../../contexts/ReviewContext';
import { WhatAxisReview } from '../../components/WhatAxisReview';
import { HowAxisReview } from '../../components/HowAxisReview';
import { PerformanceGridReview } from '../../components/PerformanceGridReview';
import { ReviewActions } from '../../components/ReviewActions';
import { VoiceInputButton } from '../../components/VoiceInputButton';
import '../Pages.css';
import '../ReviewForm.css';

/**
 * ReviewDetail - API-backed review detail/edit page
 * Wraps content with ReviewProvider for the specific reviewId
 */
export function ReviewDetail() {
  const { reviewId } = useParams();

  return (
    <ReviewProvider reviewId={reviewId}>
      <ReviewDetailContent />
    </ReviewProvider>
  );
}

/**
 * Inner content component that consumes ReviewContext
 */
function ReviewDetailContent() {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const {
    review,
    isLoading,
    isSaving,
    error,
    isDirty,
    updateReview,
    canScoreGoals,
  } = useReview();

  if (isLoading) {
    return (
      <div className="page">
        <div className="review-loading">
          <div className="loading-spinner-small" />
          <p>{t('common.loading')}</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="page">
        <div className="card review-error">
          <div className="error-icon">!</div>
          <h2>{t('common.error')}</h2>
          <p>{error}</p>
          <button
            className="btn btn-primary"
            onClick={() => navigate(-1)}
          >
            {t('common.goBack')}
          </button>
        </div>
      </div>
    );
  }

  if (!review) {
    return (
      <div className="page">
        <div className="card review-not-found">
          <div className="error-icon">?</div>
          <h2>{t('review.notFound') || 'Review Not Found'}</h2>
          <p>{t('review.notFoundDesc') || 'The requested review could not be found.'}</p>
          <button
            className="btn btn-primary"
            onClick={() => navigate('/my-reviews')}
          >
            {t('common.goBack') || 'Go Back'}
          </button>
        </div>
      </div>
    );
  }

  const employee = review.employee || {};
  const manager = review.manager || {};
  const tovLevel = review.tovLevel || {};

  const stageLabels = {
    DRAFT: t('review.stages.draft') || 'Draft',
    GOAL_SETTING: t('review.stages.goalSetting') || 'Goal Setting',
    GOAL_SETTING_COMPLETE: t('review.stages.goalSettingComplete') || 'Goals Complete',
    MID_YEAR_REVIEW: t('review.stages.midYear') || 'Mid-Year Review',
    MID_YEAR_COMPLETE: t('review.stages.midYearComplete') || 'Mid-Year Complete',
    END_YEAR_REVIEW: t('review.stages.endYear') || 'End-Year Review',
    PENDING_SIGNATURES: t('review.stages.pendingSignatures') || 'Pending Signatures',
    COMPLETED: t('review.stages.completed') || 'Completed',
  };

  return (
    <div className="page review-form-page">
      {/* Back Navigation */}
      <div className="review-back-nav">
        <button className="back-link" onClick={() => navigate(-1)}>
          ← {t('common.goBack') || 'Go Back'}
        </button>
        <div className="save-status">
          {isSaving && (
            <span className="save-status-saving">
              <span className="save-spinner" />
              {t('review.saving') || 'Saving...'}
            </span>
          )}
          {!isSaving && isDirty && (
            <span className="save-status-unsaved">{t('review.unsaved') || 'Unsaved changes'}</span>
          )}
          {!isSaving && !isDirty && !isLoading && (
            <span className="save-status-saved">✓ {t('review.saved') || 'Saved'}</span>
          )}
        </div>
      </div>

      {/* Review Header */}
      <div className="review-header-card card">
        <div className="review-header-content">
          <div className="review-employee-info">
            <h1 className="review-employee-name">
              {employee.firstName} {employee.lastName}
            </h1>
            <p className="review-employee-details">
              {employee.functionTitle?.name || employee.functionTitle} | {review.year}
            </p>
          </div>
          <div className="review-meta">
            <span className={`review-stage-badge stage-${review.status?.toLowerCase()}`}>
              {stageLabels[review.status] || review.status}
            </span>
            <span className="review-tov-level">
              {t('employee.tovLevel') || 'TOV Level'}: {tovLevel.code || review.tovLevelId}
            </span>
          </div>
        </div>
        {manager.firstName && (
          <p className="review-manager-info">
            {t('employee.managerName') || 'Manager'}: {manager.firstName} {manager.lastName}
          </p>
        )}
      </div>

      {/* Summary Section */}
      <SummarySection review={review} updateReview={updateReview} />

      {/* Goals (WHAT axis) */}
      <WhatAxisReview />

      {/* Competencies (HOW axis) */}
      <HowAxisReview />

      {/* Performance Grid */}
      <PerformanceGridReview />

      {/* Self Assessment */}
      <SelfAssessmentSection review={review} updateReview={updateReview} />

      {/* Comments */}
      <CommentsSection review={review} updateReview={updateReview} canScoreGoals={canScoreGoals} />

      {/* Actions */}
      <ReviewActions />
    </div>
  );
}

function SummarySection({ review, updateReview }) {
  const { t } = useLanguage();

  const handleVoiceInput = (transcript) => {
    const current = review.summary || '';
    updateReview({ summary: current ? `${current} ${transcript}` : transcript });
  };

  return (
    <section className="section card">
      <h2 className="section-title">{t('summary.title') || 'Summary'}</h2>
      <div className="form-group">
        <div className="textarea-with-voice">
          <textarea
            value={review.summary || ''}
            onChange={(e) => updateReview({ summary: e.target.value })}
            placeholder={t('summary.placeholder') || 'Enter a summary...'}
            rows={3}
          />
          <VoiceInputButton onTranscript={handleVoiceInput} />
        </div>
      </div>
    </section>
  );
}

function SelfAssessmentSection({ review, updateReview }) {
  const { t } = useLanguage();
  const { canEditGoals } = useReview();

  const isEndYear = review.status === 'END_YEAR_REVIEW' || review.status === 'PENDING_SIGNATURES' || review.status === 'COMPLETED';
  const fieldName = isEndYear ? 'employeeSummaryEndYear' : 'employeeSummaryMidYear';
  const value = review[fieldName] || '';

  const handleChange = (newValue) => {
    updateReview({ [fieldName]: newValue });
  };

  const handleVoiceInput = (transcript) => {
    handleChange(value ? `${value} ${transcript}` : transcript);
  };

  return (
    <section className="section card">
      <h2 className="section-title">{t('selfAssessment.title') || 'Self Assessment'}</h2>
      <div className="form-group">
        <div className="textarea-with-voice">
          <textarea
            value={value}
            onChange={(e) => handleChange(e.target.value)}
            placeholder={t('selfAssessment.placeholder') || 'Enter self assessment...'}
            rows={5}
          />
          <VoiceInputButton onTranscript={handleVoiceInput} />
        </div>
      </div>
    </section>
  );
}

function CommentsSection({ review, updateReview, canScoreGoals }) {
  const { t } = useLanguage();

  const isEndYear = review.status === 'END_YEAR_REVIEW' || review.status === 'PENDING_SIGNATURES' || review.status === 'COMPLETED';
  const fieldName = isEndYear ? 'managerSummaryEndYear' : 'managerSummaryMidYear';
  const value = review[fieldName] || '';

  const handleChange = (newValue) => {
    updateReview({ [fieldName]: newValue });
  };

  const handleVoiceInput = (transcript) => {
    handleChange(value ? `${value} ${transcript}` : transcript);
  };

  if (!canScoreGoals || (typeof canScoreGoals === 'function' && !canScoreGoals())) {
    if (!value) return null;
    return (
      <section className="section card">
        <h2 className="section-title">{t('comments.title') || 'Manager Comments'}</h2>
        <div className="readonly-content">
          <p>{value}</p>
        </div>
      </section>
    );
  }

  return (
    <section className="section card">
      <h2 className="section-title">{t('comments.title') || 'Manager Comments'}</h2>
      <div className="form-group">
        <div className="textarea-with-voice">
          <textarea
            value={value}
            onChange={(e) => handleChange(e.target.value)}
            placeholder={t('comments.placeholder') || 'Enter manager comments...'}
            rows={5}
          />
          <VoiceInputButton onTranscript={handleVoiceInput} />
        </div>
      </div>
    </section>
  );
}
