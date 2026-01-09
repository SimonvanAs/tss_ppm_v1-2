import { useLanguage } from '../../../../contexts/LanguageContext';

export function ManagersViewPanel({ comparison }) {
  const { t } = useLanguage();

  if (!comparison) return null;

  return (
    <div className="managers-view-panel">
      <div className="manager-stats-header">
        <span>Company Averages:</span>
        <span className="avg-score">WHAT: {comparison.companyAverages?.whatScore?.toFixed(2) || '-'}</span>
        <span className="avg-score">HOW: {comparison.companyAverages?.howScore?.toFixed(2) || '-'}</span>
      </div>
      <div className="manager-list">
        {comparison.managers?.map(manager => (
          <div key={manager.managerId} className="manager-card">
            <div className="manager-info">
              <strong>{manager.managerName}</strong>
              <span className="team-size">{manager.teamSize} {t('pages.calibration.comparison.teamSize')}</span>
            </div>
            <div className="manager-scores">
              <div className="score-item">
                <span className="score-label">WHAT</span>
                <span className={`score-value ${Math.abs(manager.avgWhatScore - comparison.companyAverages.whatScore) > 0.5 ? 'deviation' : ''}`}>
                  {manager.avgWhatScore?.toFixed(2)}
                </span>
              </div>
              <div className="score-item">
                <span className="score-label">HOW</span>
                <span className={`score-value ${Math.abs(manager.avgHowScore - comparison.companyAverages.howScore) > 0.5 ? 'deviation' : ''}`}>
                  {manager.avgHowScore?.toFixed(2)}
                </span>
              </div>
              <div className="score-item">
                <span className="score-label">{t('pages.calibration.distribution.topTalent')}</span>
                <span className={`score-value ${manager.topTalentPercentage > 40 ? 'high' : ''}`}>
                  {manager.topTalentPercentage}%
                </span>
              </div>
              <div className="score-item">
                <span className="score-label">{t('pages.calibration.distribution.concern')}</span>
                <span className={`score-value ${manager.concernPercentage > 30 ? 'high' : ''}`}>
                  {manager.concernPercentage}%
                </span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
