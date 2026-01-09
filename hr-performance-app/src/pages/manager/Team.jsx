import { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../../contexts/LanguageContext';
import { useAuth } from '../../contexts/AuthContext';
import { usersApi, reviewsApi } from '../../services/api';
import { roundToGridPosition, getGridColor } from '../../utils/analyticsUtils';
import { SignatureStatus } from '../../components/SignatureStatus';
import '../Pages.css';

// Grid position labels
const GRID_LABELS = {
  '1-1': 'C1', '2-1': 'B1', '3-1': 'A1',
  '1-2': 'C2', '2-2': 'B2', '3-2': 'A2',
  '1-3': 'C3', '2-3': 'B3', '3-3': 'A3',
};

// Performance tier based on grid position
function getPerformanceTier(whatPos, howPos) {
  if (!whatPos || !howPos) return null;
  const key = `${whatPos}-${howPos}`;
  const topTalent = ['3-3', '2-3', '3-2'];
  const solid = ['2-2', '1-3', '3-1'];
  const needsImprovement = ['1-2', '2-1'];
  const concern = ['1-1'];

  if (topTalent.includes(key)) return 'top';
  if (solid.includes(key)) return 'solid';
  if (needsImprovement.includes(key)) return 'improvement';
  if (concern.includes(key)) return 'concern';
  return null;
}

// Team Statistics Component
function TeamStats({ teamMembers, t }) {
  const stats = useMemo(() => {
    const withReviews = teamMembers.filter(m => m.currentReview);
    const completed = withReviews.filter(m => m.currentReview?.status === 'COMPLETED');

    let totalWhat = 0, totalHow = 0, scoredCount = 0;
    let topPerformers = 0;

    withReviews.forEach(m => {
      const review = m.currentReview;
      const whatScore = review.whatScoreEndYear || review.whatScoreMidYear;
      const howScore = review.howScoreEndYear || review.howScoreMidYear;

      if (whatScore && howScore) {
        totalWhat += whatScore;
        totalHow += howScore;
        scoredCount++;

        const tier = getPerformanceTier(
          roundToGridPosition(whatScore),
          roundToGridPosition(howScore)
        );
        if (tier === 'top') topPerformers++;
      }
    });

    return {
      teamSize: teamMembers.length,
      withReviews: withReviews.length,
      completed: completed.length,
      completionRate: teamMembers.length > 0
        ? Math.round((completed.length / teamMembers.length) * 100)
        : 0,
      avgWhat: scoredCount > 0 ? (totalWhat / scoredCount).toFixed(2) : '-',
      avgHow: scoredCount > 0 ? (totalHow / scoredCount).toFixed(2) : '-',
      topPerformers,
    };
  }, [teamMembers]);

  return (
    <div className="stats-grid">
      <div className="stat-card">
        <div className="stat-value">{stats.teamSize}</div>
        <div className="stat-label">{t('pages.team.stats.teamSize')}</div>
      </div>
      <div className="stat-card">
        <div className="stat-value">{stats.completed}/{stats.withReviews}</div>
        <div className="stat-label">{t('pages.team.stats.completed')}</div>
      </div>
      <div className="stat-card highlight">
        <div className="stat-value">{stats.completionRate}%</div>
        <div className="stat-label">{t('pages.team.stats.completionRate')}</div>
      </div>
      <div className="stat-card">
        <div className="stat-value">{stats.avgWhat}</div>
        <div className="stat-label">{t('pages.team.stats.avgWhat')}</div>
      </div>
      <div className="stat-card">
        <div className="stat-value">{stats.avgHow}</div>
        <div className="stat-label">{t('pages.team.stats.avgHow')}</div>
      </div>
      <div className="stat-card" style={stats.topPerformers > 0 ? { borderColor: '#28A745' } : {}}>
        <div className="stat-value" style={{ color: '#28A745' }}>{stats.topPerformers}</div>
        <div className="stat-label">{t('pages.team.stats.topPerformers')}</div>
      </div>
    </div>
  );
}

export function Team() {
  const { t } = useLanguage();
  const { user } = useAuth();
  const [teamMembers, setTeamMembers] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [sortField, setSortField] = useState('name');
  const [sortDirection, setSortDirection] = useState('asc');
  const [statusFilter, setStatusFilter] = useState('all');
  const [yearFilter, setYearFilter] = useState(new Date().getFullYear());

  useEffect(() => {
    loadTeam();
  }, [yearFilter]);

  const loadTeam = async () => {
    try {
      setIsLoading(true);
      setError(null);

      const usersData = await usersApi.list({ managerId: user?.id });
      const users = usersData.data || [];

      const teamWithReviews = await Promise.all(
        users.map(async (member) => {
          try {
            const reviewsData = await reviewsApi.list({ employeeId: member.id });
            const currentReview = (reviewsData.reviews || [])
              .filter(r => r.year === yearFilter)
              .sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt))[0];
            return { ...member, currentReview };
          } catch {
            return { ...member, currentReview: null };
          }
        })
      );

      setTeamMembers(teamWithReviews);
    } catch (err) {
      console.error('Failed to load team:', err);
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  const filteredAndSortedMembers = useMemo(() => {
    let result = [...teamMembers];

    if (statusFilter !== 'all') {
      result = result.filter(m => {
        if (statusFilter === 'no-review') return !m.currentReview;
        return m.currentReview?.status === statusFilter;
      });
    }

    result.sort((a, b) => {
      let aVal, bVal;

      switch (sortField) {
        case 'name':
          aVal = `${a.firstName} ${a.lastName}`.toLowerCase();
          bVal = `${b.firstName} ${b.lastName}`.toLowerCase();
          break;
        case 'what':
          aVal = a.currentReview?.whatScoreEndYear || a.currentReview?.whatScoreMidYear || 0;
          bVal = b.currentReview?.whatScoreEndYear || b.currentReview?.whatScoreMidYear || 0;
          break;
        case 'how':
          aVal = a.currentReview?.howScoreEndYear || a.currentReview?.howScoreMidYear || 0;
          bVal = b.currentReview?.howScoreEndYear || b.currentReview?.howScoreMidYear || 0;
          break;
        default:
          aVal = a.firstName;
          bVal = b.firstName;
      }

      if (aVal < bVal) return sortDirection === 'asc' ? -1 : 1;
      if (aVal > bVal) return sortDirection === 'asc' ? 1 : -1;
      return 0;
    });

    return result;
  }, [teamMembers, sortField, sortDirection, statusFilter]);

  const handleSort = (field) => {
    if (sortField === field) {
      setSortDirection(d => d === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDirection('asc');
    }
  };

  const getStatusClass = (status) => {
    if (!status) return 'draft';
    switch (status) {
      case 'DRAFT': return 'draft';
      case 'COMPLETED': return 'completed';
      case 'PENDING_EMPLOYEE_SIGNATURE':
      case 'PENDING_MANAGER_SIGNATURE': return 'signature-pending';
      default: return 'in-progress';
    }
  };

  const isSignatureStatus = (status) => {
    return ['PENDING_EMPLOYEE_SIGNATURE', 'PENDING_MANAGER_SIGNATURE', 'COMPLETED'].includes(status);
  };

  const handleSignatureStatusChange = (memberId, reviewId, newStatus) => {
    setTeamMembers(prev =>
      prev.map(m => {
        if (m.id === memberId && m.currentReview?.id === reviewId) {
          return { ...m, currentReview: { ...m.currentReview, status: newStatus } };
        }
        return m;
      })
    );
  };

  const getScoreClass = (score) => {
    if (!score) return '';
    if (score >= 2.5) return 'high';
    if (score >= 1.5) return 'medium';
    return 'low';
  };

  const getGridPosition = (member) => {
    const review = member.currentReview;
    if (!review) return '-';

    const whatScore = review.whatScoreEndYear || review.whatScoreMidYear;
    const howScore = review.howScoreEndYear || review.howScoreMidYear;

    if (!whatScore || !howScore) return '-';

    const whatPos = roundToGridPosition(whatScore);
    const howPos = roundToGridPosition(howScore);

    return GRID_LABELS[`${whatPos}-${howPos}`] || '-';
  };

  const handleStartReview = async (member) => {
    try {
      if (!member.tovLevelId) {
        setError(t('pages.team.errors.noTovLevel') || 'Employee does not have a TOV level assigned.');
        return;
      }

      await reviewsApi.create({
        employeeId: member.id,
        managerId: user.id,
        year: yearFilter,
        tovLevelId: member.tovLevelId,
      });
      loadTeam();
    } catch (err) {
      console.error('Failed to start review:', err);
      setError(err.message);
    }
  };

  const SortHeader = ({ field, children }) => (
    <th
      onClick={() => handleSort(field)}
      style={{ cursor: 'pointer', userSelect: 'none' }}
      className={sortField === field ? 'sorted' : ''}
    >
      {children}
      {sortField === field && (
        <span className="sort-indicator">{sortDirection === 'asc' ? ' ▲' : ' ▼'}</span>
      )}
    </th>
  );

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

  return (
    <div className="page">
      <div className="page-header">
        <h1 className="page-title">{t('pages.team.title')}</h1>
        <p className="page-subtitle">{t('pages.team.subtitle')}</p>
      </div>

      {error && (
        <div className="card" style={{ marginBottom: 16, background: 'rgba(220, 53, 69, 0.05)', borderColor: '#DC3545' }}>
          <p style={{ color: '#DC3545', margin: 0 }}>{error}</p>
        </div>
      )}

      {teamMembers.length === 0 ? (
        <div className="card">
          <div className="empty-state">
            <svg className="empty-state-icon" viewBox="0 0 24 24" fill="currentColor">
              <path d="M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5c-1.66 0-3 1.34-3 3s1.34 3 3 3zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5C6.34 5 5 6.34 5 8s1.34 3 3 3zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5c0-2.33-4.67-3.5-7-3.5z"/>
            </svg>
            <p className="empty-state-title">{t('pages.team.noReports')}</p>
          </div>
        </div>
      ) : (
        <>
          <TeamStats teamMembers={teamMembers} t={t} />

          <div className="card">
            <div className="table-controls">
              <div className="filter-group">
                <label>{t('pages.team.filters.year')}:</label>
                <select
                  value={yearFilter}
                  onChange={(e) => setYearFilter(Number(e.target.value))}
                  className="filter-select"
                >
                  {[0, 1, 2].map(offset => {
                    const year = new Date().getFullYear() - offset;
                    return <option key={year} value={year}>{year}</option>;
                  })}
                </select>
              </div>

              <div className="filter-group">
                <label>{t('pages.team.filters.status')}:</label>
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="filter-select"
                >
                  <option value="all">{t('pages.team.filters.allStatuses')}</option>
                  <option value="no-review">{t('pages.team.filters.noReview')}</option>
                  <option value="DRAFT">{t('review.stages.DRAFT')}</option>
                  <option value="COMPLETED">{t('review.stages.COMPLETED')}</option>
                </select>
              </div>

              <Link to="/nine-grid" className="btn btn-secondary btn-sm">
                <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor">
                  <path d="M3 3v8h8V3H3zm6 6H5V5h4v4zm-6 4v8h8v-8H3zm6 6H5v-4h4v4zm4-16v8h8V3h-8zm6 6h-4V5h4v4zm-6 4v8h8v-8h-8zm6 6h-4v-4h4v4z"/>
                </svg>
                {t('pages.team.viewNineGrid') || '9-Grid View'}
              </Link>
            </div>

            <table className="data-table">
              <thead>
                <tr>
                  <SortHeader field="name">{t('pages.team.employee')}</SortHeader>
                  <th>{t('pages.team.role')}</th>
                  <SortHeader field="what">WHAT</SortHeader>
                  <SortHeader field="how">HOW</SortHeader>
                  <th>{t('pages.team.grid')}</th>
                  <th>{t('pages.team.status')}</th>
                  <th>{t('signature.title') || 'Signature'}</th>
                  <th className="actions-cell">{t('pages.team.actions')}</th>
                </tr>
              </thead>
              <tbody>
                {filteredAndSortedMembers.map((member) => {
                  const whatScore = member.currentReview?.whatScoreEndYear || member.currentReview?.whatScoreMidYear;
                  const howScore = member.currentReview?.howScoreEndYear || member.currentReview?.howScoreMidYear;
                  const gridPos = getGridPosition(member);
                  const gridColor = whatScore && howScore
                    ? getGridColor(roundToGridPosition(whatScore), roundToGridPosition(howScore))
                    : '#E5E7EB';

                  return (
                    <tr key={member.id}>
                      <td>
                        <div>
                          <strong>{member.firstName} {member.lastName}</strong>
                          <div style={{ fontSize: '0.75rem', color: '#666' }}>{member.email}</div>
                        </div>
                      </td>
                      <td>{member.functionTitle?.name || '-'}</td>
                      <td>
                        {whatScore ? (
                          <span className={`score-badge ${getScoreClass(whatScore)}`}>
                            {whatScore.toFixed(2)}
                          </span>
                        ) : '-'}
                      </td>
                      <td>
                        {howScore ? (
                          <span className={`score-badge ${getScoreClass(howScore)}`}>
                            {howScore.toFixed(2)}
                          </span>
                        ) : '-'}
                      </td>
                      <td>
                        <span
                          className="grid-position-badge"
                          style={{
                            backgroundColor: gridColor,
                            color: gridPos !== '-' ? 'white' : '#666'
                          }}
                        >
                          {gridPos}
                        </span>
                      </td>
                      <td>
                        {member.currentReview ? (
                          <span className={`status-badge ${getStatusClass(member.currentReview.status)}`}>
                            {t(`review.stages.${member.currentReview.status}`) || member.currentReview.status}
                          </span>
                        ) : (
                          <span style={{ color: '#999', fontSize: '0.875rem' }}>
                            {t('pages.team.noActiveReview')}
                          </span>
                        )}
                      </td>
                      <td>
                        {member.currentReview && isSignatureStatus(member.currentReview.status) ? (
                          <SignatureStatus
                            reviewId={member.currentReview.id}
                            reviewStatus={member.currentReview.status}
                            reviewSummary={{
                              employeeName: `${member.firstName} ${member.lastName}`,
                              year: member.currentReview.year || yearFilter,
                              whatScore,
                              howScore,
                            }}
                            onStatusChange={(newStatus) =>
                              handleSignatureStatusChange(member.id, member.currentReview.id, newStatus)
                            }
                            compact
                          />
                        ) : '-'}
                      </td>
                      <td className="actions-cell">
                        <div style={{ display: 'flex', gap: '6px' }}>
                          {member.currentReview ? (
                            <Link
                              to={`/review/${member.currentReview.id}`}
                              className="btn btn-sm btn-primary"
                            >
                              {t('pages.team.viewReview')}
                            </Link>
                          ) : (
                            <button
                              className="btn btn-sm btn-secondary"
                              onClick={() => handleStartReview(member)}
                            >
                              {t('pages.team.startReview')}
                            </button>
                          )}
                          <Link
                            to={`/history/${member.id}`}
                            className="btn btn-sm btn-secondary"
                            title={t('pages.history.viewHistory')}
                          >
                            <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor">
                              <path d="M3.5 18.49l6-6.01 4 4L22 6.92l-1.41-1.41-7.09 7.97-4-4L2 16.99l1.5 1.5z"/>
                            </svg>
                          </Link>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>

            {filteredAndSortedMembers.length === 0 && (
              <div className="empty-state" style={{ padding: '24px' }}>
                <p>{t('pages.team.noMatchingMembers')}</p>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
