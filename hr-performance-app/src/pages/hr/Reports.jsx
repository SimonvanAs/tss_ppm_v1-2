import { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../../contexts/LanguageContext';
import { useAuth } from '../../contexts/AuthContext';
import { reviewsApi, usersApi, adminApi } from '../../services/api';
import { roundToGridPosition, getGridColor } from '../../utils/analyticsUtils';
import '../Pages.css';

// Grid position labels
const GRID_LABELS = {
  '1-1': 'C1', '2-1': 'B1', '3-1': 'A1',
  '1-2': 'C2', '2-2': 'B2', '3-2': 'A2',
  '1-3': 'C3', '2-3': 'B3', '3-3': 'A3',
};

export function Reports() {
  const { t } = useLanguage();
  const { user } = useAuth();
  const [reviews, setReviews] = useState([]);
  const [users, setUsers] = useState([]);
  const [businessUnits, setBusinessUnits] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  const [filters, setFilters] = useState({
    year: new Date().getFullYear(),
    businessUnitId: '',
  });

  useEffect(() => {
    loadData();
  }, [filters.year, filters.businessUnitId]);

  const loadData = async () => {
    try {
      setIsLoading(true);
      setError(null);

      const [reviewsData, usersData, busData] = await Promise.all([
        reviewsApi.list({ year: filters.year }),
        usersApi.list(),
        adminApi.getBusinessUnits().catch(() => ({ businessUnits: [] })),
      ]);

      setReviews(reviewsData.reviews || []);
      setUsers(usersData.data || []);
      setBusinessUnits(busData.businessUnits || busData || []);
    } catch (err) {
      console.error('Failed to load reports data:', err);
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  // Calculate statistics
  const stats = useMemo(() => {
    const filteredReviews = filters.businessUnitId
      ? reviews.filter(r => {
          const emp = users.find(u => u.id === r.employeeId);
          return emp?.businessUnitId === filters.businessUnitId;
        })
      : reviews;

    const completed = filteredReviews.filter(r => r.status === 'COMPLETED');
    const scoredReviews = filteredReviews.filter(r =>
      (r.whatScoreEndYear || r.whatScoreMidYear) && (r.howScoreEndYear || r.howScoreMidYear)
    );

    let totalWhat = 0;
    let totalHow = 0;
    const gridDistribution = {};

    scoredReviews.forEach(r => {
      const whatScore = r.whatScoreEndYear || r.whatScoreMidYear;
      const howScore = r.howScoreEndYear || r.howScoreMidYear;

      totalWhat += whatScore;
      totalHow += howScore;

      const whatPos = roundToGridPosition(whatScore);
      const howPos = roundToGridPosition(howScore);
      const key = `${whatPos}-${howPos}`;

      gridDistribution[key] = (gridDistribution[key] || 0) + 1;
    });

    return {
      totalReviews: filteredReviews.length,
      completedReviews: completed.length,
      completionRate: filteredReviews.length > 0
        ? Math.round((completed.length / filteredReviews.length) * 100)
        : 0,
      scoredCount: scoredReviews.length,
      avgWhat: scoredReviews.length > 0 ? (totalWhat / scoredReviews.length).toFixed(2) : '-',
      avgHow: scoredReviews.length > 0 ? (totalHow / scoredReviews.length).toFixed(2) : '-',
      gridDistribution,
    };
  }, [reviews, users, filters.businessUnitId]);

  const handleExport = (format) => {
    // Create CSV content for export
    const headers = ['Employee', 'Email', 'Business Unit', 'WHAT Score', 'HOW Score', 'Grid Position', 'Status'];
    const rows = reviews.map(r => {
      const emp = users.find(u => u.id === r.employeeId);
      const bu = businessUnits.find(b => b.id === emp?.businessUnitId);
      const whatScore = r.whatScoreEndYear || r.whatScoreMidYear;
      const howScore = r.howScoreEndYear || r.howScoreMidYear;
      let gridPos = '-';

      if (whatScore && howScore) {
        const whatPos = roundToGridPosition(whatScore);
        const howPos = roundToGridPosition(howScore);
        gridPos = GRID_LABELS[`${whatPos}-${howPos}`] || '-';
      }

      return [
        emp ? `${emp.firstName} ${emp.lastName}` : 'Unknown',
        emp?.email || '',
        bu?.name || '',
        whatScore ? whatScore.toFixed(2) : '',
        howScore ? howScore.toFixed(2) : '',
        gridPos,
        r.status,
      ];
    });

    const csvContent = [headers, ...rows]
      .map(row => row.map(cell => `"${cell}"`).join(','))
      .join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `performance-report-${filters.year}.csv`;
    link.click();
  };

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

  const currentYear = new Date().getFullYear();
  const yearOptions = Array.from({ length: 5 }, (_, i) => currentYear - i);

  if (isLoading) {
    return (
      <div className="page">
        <div className="loading-state">
          <div className="loading-spinner-small"></div>
          <p>{t('common.loading') || 'Loading reports...'}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1 className="page-title">{t('pages.reports.title') || 'Reports & Analytics'}</h1>
          <p className="page-subtitle">{t('pages.reports.subtitle') || 'Performance analytics and export tools'}</p>
        </div>
        <div className="page-actions">
          <button className="btn btn-primary" onClick={() => handleExport('csv')}>
            <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor">
              <path d="M19 9h-4V3H9v6H5l7 7 7-7zM5 18v2h14v-2H5z"/>
            </svg>
            {t('pages.reports.export') || 'Export CSV'}
          </button>
        </div>
      </div>

      {error && (
        <div className="card" style={{ marginBottom: 16, background: 'rgba(220, 53, 69, 0.05)', borderColor: '#DC3545' }}>
          <p style={{ color: '#DC3545', margin: 0 }}>{error}</p>
        </div>
      )}

      {/* Filters */}
      <div className="card" style={{ marginBottom: 24 }}>
        <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', alignItems: 'center' }}>
          <div>
            <label style={{ display: 'block', fontSize: '0.75rem', color: '#666', marginBottom: 4 }}>
              {t('pages.team.filters.year') || 'Year'}
            </label>
            <select
              value={filters.year}
              onChange={(e) => setFilters(f => ({ ...f, year: parseInt(e.target.value) }))}
              className="filter-select"
            >
              {yearOptions.map(year => (
                <option key={year} value={year}>{year}</option>
              ))}
            </select>
          </div>

          {businessUnits.length > 0 && (
            <div>
              <label style={{ display: 'block', fontSize: '0.75rem', color: '#666', marginBottom: 4 }}>
                {t('pages.calibration.businessUnit') || 'Business Unit'}
              </label>
              <select
                value={filters.businessUnitId}
                onChange={(e) => setFilters(f => ({ ...f, businessUnitId: e.target.value }))}
                className="filter-select"
              >
                <option value="">{t('common.all') || 'All'}</option>
                {businessUnits.map(bu => (
                  <option key={bu.id} value={bu.id}>{bu.name}</option>
                ))}
              </select>
            </div>
          )}

          <div style={{ marginLeft: 'auto' }}>
            <Link to="/calibration" className="btn btn-secondary">
              {t('nav.calibration') || 'Calibration Sessions'}
            </Link>
          </div>
        </div>
      </div>

      {/* Statistics */}
      <div className="stats-grid" style={{ marginBottom: 24 }}>
        <div className="stat-card">
          <div className="stat-value">{stats.totalReviews}</div>
          <div className="stat-label">{t('pages.reports.totalReviews') || 'Total Reviews'}</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{stats.completedReviews}</div>
          <div className="stat-label">{t('pages.reports.completedReviews') || 'Completed'}</div>
        </div>
        <div className="stat-card highlight">
          <div className="stat-value">{stats.completionRate}%</div>
          <div className="stat-label">{t('pages.reports.completionRate') || 'Completion Rate'}</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{stats.avgWhat}</div>
          <div className="stat-label">{t('pages.reports.avgWhat') || 'Avg WHAT'}</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{stats.avgHow}</div>
          <div className="stat-label">{t('pages.reports.avgHow') || 'Avg HOW'}</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{stats.scoredCount}</div>
          <div className="stat-label">{t('pages.reports.scored') || 'Scored'}</div>
        </div>
      </div>

      {/* 9-Grid Distribution */}
      <div className="card">
        <div className="card-header">
          <h3 className="card-title">{t('pages.reports.gridDistribution') || '9-Grid Distribution'}</h3>
        </div>
        <div style={{ padding: '24px' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px', maxWidth: '400px', margin: '0 auto' }}>
            {positions.map(pos => {
              const key = `${pos.what}-${pos.how}`;
              const count = stats.gridDistribution[key] || 0;
              const color = getGridColor(pos.what, pos.how);

              return (
                <div
                  key={key}
                  style={{
                    backgroundColor: color,
                    aspectRatio: '1',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    borderRadius: '8px',
                    color: 'white',
                    minHeight: '80px',
                  }}
                >
                  <span style={{ fontSize: '1.5rem', fontWeight: 'bold' }}>{count}</span>
                  <span style={{ fontSize: '0.75rem', opacity: 0.8 }}>{pos.label}</span>
                </div>
              );
            })}
          </div>

          {/* Legend */}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '16px', marginTop: '24px', justifyContent: 'center' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <span style={{ width: '16px', height: '16px', backgroundColor: '#1B5E20', borderRadius: '4px' }}></span>
              <span style={{ fontSize: '0.875rem' }}>{t('pages.team.topTalent') || 'Top Talent'}</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <span style={{ width: '16px', height: '16px', backgroundColor: '#28A745', borderRadius: '4px' }}></span>
              <span style={{ fontSize: '0.875rem' }}>{t('pages.team.solidPerformer') || 'Solid Performer'}</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <span style={{ width: '16px', height: '16px', backgroundColor: '#FFA500', borderRadius: '4px' }}></span>
              <span style={{ fontSize: '0.875rem' }}>{t('pages.team.needsAttention') || 'Needs Attention'}</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <span style={{ width: '16px', height: '16px', backgroundColor: '#DC3545', borderRadius: '4px' }}></span>
              <span style={{ fontSize: '0.875rem' }}>{t('pages.team.concern') || 'Concern'}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
