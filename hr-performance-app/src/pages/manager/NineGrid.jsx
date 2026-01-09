import { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../../contexts/LanguageContext';
import { useAuth } from '../../contexts/AuthContext';
import { usersApi, reviewsApi } from '../../services/api';
import { roundToGridPosition, getGridColor } from '../../utils/analyticsUtils';
import '../Pages.css';

// Grid position labels
const GRID_LABELS = {
  '1-1': 'C1', '2-1': 'B1', '3-1': 'A1',
  '1-2': 'C2', '2-2': 'B2', '3-2': 'A2',
  '1-3': 'C3', '2-3': 'B3', '3-3': 'A3',
};

export function NineGrid() {
  const { t } = useLanguage();
  const { user } = useAuth();
  const [teamMembers, setTeamMembers] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [yearFilter, setYearFilter] = useState(new Date().getFullYear());
  const [selectedCell, setSelectedCell] = useState(null);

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

  const gridData = useMemo(() => {
    const data = {};

    teamMembers.forEach(member => {
      const review = member.currentReview;
      if (!review) return;

      const whatScore = review.whatScoreEndYear || review.whatScoreMidYear;
      const howScore = review.howScoreEndYear || review.howScoreMidYear;

      if (whatScore && howScore) {
        const whatPos = roundToGridPosition(whatScore);
        const howPos = roundToGridPosition(howScore);
        const key = `${whatPos}-${howPos}`;

        if (!data[key]) {
          data[key] = { count: 0, members: [] };
        }
        data[key].count++;
        data[key].members.push({
          ...member,
          whatScore,
          howScore,
        });
      }
    });

    return data;
  }, [teamMembers]);

  const positions = [
    { what: 1, how: 3, label: 'C3' },
    { what: 2, how: 3, label: 'B3' },
    { what: 3, how: 3, label: 'A3' },
    { what: 1, how: 2, label: 'C2' },
    { what: 2, how: 2, label: 'B2' },
    { what: 3, how: 2, label: 'A2' },
    { what: 1, how: 1, label: 'C1' },
    { what: 2, how: 1, label: 'B1' },
    { what: 3, how: 1, label: 'A1' },
  ];

  const handleCellClick = (key) => {
    if (selectedCell === key) {
      setSelectedCell(null);
    } else {
      setSelectedCell(key);
    }
  };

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
        <h1 className="page-title">{t('pages.nineGrid.title') || '9-Grid Performance View'}</h1>
        <p className="page-subtitle">{t('pages.nineGrid.subtitle') || 'Team performance distribution'}</p>
      </div>

      {error && (
        <div className="card" style={{ marginBottom: 16, background: 'rgba(220, 53, 69, 0.05)', borderColor: '#DC3545' }}>
          <p style={{ color: '#DC3545', margin: 0 }}>{error}</p>
        </div>
      )}

      <div className="card" style={{ marginBottom: 24 }}>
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

          <Link to="/team" className="btn btn-secondary btn-sm">
            {t('pages.nineGrid.backToTeam') || 'Back to Team List'}
          </Link>
        </div>
      </div>

      <div className="nine-grid-container" style={{ display: 'flex', gap: '24px', flexWrap: 'wrap' }}>
        {/* Grid */}
        <div className="card" style={{ flex: '1 1 400px', minWidth: '350px' }}>
          <div className="team-grid-container" style={{ padding: '16px' }}>
            <div className="team-9grid" style={{ display: 'grid', gridTemplateColumns: '40px 1fr', gap: '8px' }}>
              {/* Y-axis label */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', writingMode: 'vertical-rl', transform: 'rotate(180deg)' }}>
                <span style={{ fontWeight: 'bold', color: '#666' }}>HOW</span>
              </div>

              {/* Grid cells */}
              <div>
                <div style={{ display: 'grid', gridTemplateColumns: '40px repeat(3, 1fr)', gap: '4px', marginBottom: '4px' }}>
                  <span></span>
                  {['1', '2', '3'].map(n => (
                    <span key={n} style={{ textAlign: 'center', color: '#666', fontSize: '0.875rem' }}>{n}</span>
                  ))}
                </div>

                {[3, 2, 1].map(how => (
                  <div key={how} style={{ display: 'grid', gridTemplateColumns: '40px repeat(3, 1fr)', gap: '4px', marginBottom: '4px' }}>
                    <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#666', fontSize: '0.875rem' }}>{how}</span>
                    {[1, 2, 3].map(what => {
                      const key = `${what}-${how}`;
                      const cellData = gridData[key] || { count: 0, members: [] };
                      const color = getGridColor(what, how);
                      const isSelected = selectedCell === key;

                      return (
                        <button
                          key={key}
                          onClick={() => cellData.count > 0 && handleCellClick(key)}
                          style={{
                            backgroundColor: color,
                            aspectRatio: '1',
                            display: 'flex',
                            flexDirection: 'column',
                            alignItems: 'center',
                            justifyContent: 'center',
                            borderRadius: '8px',
                            border: isSelected ? '3px solid #004A91' : '2px solid transparent',
                            cursor: cellData.count > 0 ? 'pointer' : 'default',
                            transition: 'transform 0.1s, border 0.1s',
                            transform: isSelected ? 'scale(1.05)' : 'scale(1)',
                            minHeight: '80px',
                          }}
                          disabled={cellData.count === 0}
                        >
                          <span style={{ fontSize: '1.5rem', fontWeight: 'bold', color: 'white' }}>
                            {cellData.count}
                          </span>
                          <span style={{ fontSize: '0.75rem', color: 'rgba(255,255,255,0.8)' }}>
                            {GRID_LABELS[key]}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                ))}

                <div style={{ textAlign: 'center', color: '#666', fontWeight: 'bold', marginTop: '8px' }}>
                  WHAT
                </div>
              </div>
            </div>

            {/* Legend */}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '16px', marginTop: '24px', justifyContent: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <span style={{ width: '16px', height: '16px', backgroundColor: '#1B5E20', borderRadius: '4px' }}></span>
                <span style={{ fontSize: '0.875rem' }}>{t('pages.team.topTalent')}</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <span style={{ width: '16px', height: '16px', backgroundColor: '#28A745', borderRadius: '4px' }}></span>
                <span style={{ fontSize: '0.875rem' }}>{t('pages.team.solidPerformer')}</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <span style={{ width: '16px', height: '16px', backgroundColor: '#FFA500', borderRadius: '4px' }}></span>
                <span style={{ fontSize: '0.875rem' }}>{t('pages.team.needsAttention')}</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <span style={{ width: '16px', height: '16px', backgroundColor: '#DC3545', borderRadius: '4px' }}></span>
                <span style={{ fontSize: '0.875rem' }}>{t('pages.team.concern')}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Employee Details Panel */}
        <div className="card" style={{ flex: '1 1 300px', minWidth: '280px' }}>
          <div className="card-header">
            <h3 className="card-title">
              {selectedCell
                ? `${GRID_LABELS[selectedCell]} - ${gridData[selectedCell]?.count || 0} ${t('pages.nineGrid.employees') || 'employees'}`
                : t('pages.nineGrid.selectCell') || 'Select a cell to view employees'
              }
            </h3>
          </div>

          {selectedCell && gridData[selectedCell]?.members?.length > 0 ? (
            <div style={{ padding: '16px' }}>
              {gridData[selectedCell].members.map(member => (
                <div
                  key={member.id}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '12px',
                    borderBottom: '1px solid #eee',
                  }}
                >
                  <div>
                    <strong>{member.firstName} {member.lastName}</strong>
                    <div style={{ fontSize: '0.75rem', color: '#666' }}>
                      {member.functionTitle?.name || '-'}
                    </div>
                    <div style={{ fontSize: '0.75rem', color: '#999', marginTop: '4px' }}>
                      WHAT: {member.whatScore?.toFixed(2)} | HOW: {member.howScore?.toFixed(2)}
                    </div>
                  </div>
                  <Link
                    to={`/review/${member.currentReview?.id}`}
                    className="btn btn-sm btn-primary"
                  >
                    {t('pages.team.viewReview') || 'View'}
                  </Link>
                </div>
              ))}
            </div>
          ) : (
            <div className="empty-state" style={{ padding: '32px' }}>
              <p style={{ color: '#666' }}>
                {selectedCell
                  ? t('pages.nineGrid.noEmployeesInCell') || 'No employees in this cell'
                  : t('pages.nineGrid.clickCellPrompt') || 'Click on a cell with employees to see details'
                }
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
