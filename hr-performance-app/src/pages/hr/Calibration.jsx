import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useLanguage } from '../../contexts/LanguageContext';
import { calibrationApi, adminApi } from '../../services/api';
import '../Pages.css';

export function Calibration() {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [sessions, setSessions] = useState([]);
  const [businessUnits, setBusinessUnits] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  const [filters, setFilters] = useState({
    year: new Date().getFullYear(),
    status: '',
    businessUnitId: '',
  });

  useEffect(() => {
    loadData();
  }, [filters]);

  const loadData = async () => {
    try {
      setIsLoading(true);
      setError(null);

      const [sessionsData, busData] = await Promise.all([
        calibrationApi.getSessions({
          year: filters.year,
          ...(filters.status && { status: filters.status }),
          ...(filters.businessUnitId && { businessUnitId: filters.businessUnitId }),
        }),
        adminApi.getBusinessUnits().catch(() => ({ businessUnits: [] })),
      ]);

      setSessions(sessionsData.sessions || []);
      setBusinessUnits(busData.businessUnits || busData || []);
    } catch (err) {
      console.error('Failed to load calibration sessions:', err);
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'DRAFT': return '#6c757d';
      case 'SCHEDULED': return '#004A91';
      case 'IN_PROGRESS': return '#CC0E70';
      case 'PENDING_APPROVAL': return '#FFA500';
      case 'COMPLETED': return '#28A745';
      case 'CANCELLED': return '#DC3545';
      default: return '#6c757d';
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return '-';
    return new Date(dateString).toLocaleDateString();
  };

  const toCamelCase = (str) => {
    if (!str) return '';
    return str
      .toLowerCase()
      .split('_')
      .map((word, index) =>
        index === 0 ? word : word.charAt(0).toUpperCase() + word.slice(1)
      )
      .join('');
  };

  const currentYear = new Date().getFullYear();
  const yearOptions = Array.from({ length: 6 }, (_, i) => currentYear - 4 + i);

  const handleRowClick = (sessionId) => {
    navigate(`/calibration/${sessionId}`);
  };

  if (isLoading) {
    return (
      <div className="page">
        <div className="loading-state">
          <div className="loading-spinner-small"></div>
          <p>{t('common.loading') || 'Loading calibration sessions...'}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1 className="page-title">{t('pages.calibration.title') || 'Calibration Sessions'}</h1>
          <p className="page-subtitle">{t('pages.calibration.subtitle') || 'Manage performance calibration sessions'}</p>
        </div>
        <div className="page-actions">
          <Link to="/analytics" className="btn btn-secondary">
            <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor">
              <path d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zM9 17H7v-7h2v7zm4 0h-2V7h2v10zm4 0h-2v-4h2v4z"/>
            </svg>
            {t('nav.analytics') || 'Analytics'}
          </Link>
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

          <div>
            <label style={{ display: 'block', fontSize: '0.75rem', color: '#666', marginBottom: 4 }}>
              {t('pages.team.filters.status') || 'Status'}
            </label>
            <select
              value={filters.status}
              onChange={(e) => setFilters(f => ({ ...f, status: e.target.value }))}
              className="filter-select"
            >
              <option value="">{t('pages.team.filters.allStatuses') || 'All Statuses'}</option>
              <option value="DRAFT">{t('pages.calibration.status.draft') || 'Draft'}</option>
              <option value="SCHEDULED">{t('pages.calibration.status.scheduled') || 'Scheduled'}</option>
              <option value="IN_PROGRESS">{t('pages.calibration.status.inProgress') || 'In Progress'}</option>
              <option value="COMPLETED">{t('pages.calibration.status.completed') || 'Completed'}</option>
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
        </div>
      </div>

      {/* Sessions Table */}
      <div className="card">
        {sessions.length === 0 ? (
          <div className="empty-state">
            <svg className="empty-state-icon" viewBox="0 0 24 24" fill="currentColor">
              <path d="M12 3c-4.97 0-9 4.03-9 9s4.03 9 9 9c.83 0 1.5-.67 1.5-1.5 0-.39-.15-.74-.39-1.01-.23-.26-.38-.61-.38-.99 0-.83.67-1.5 1.5-1.5H16c2.76 0 5-2.24 5-5 0-4.42-4.03-8-9-8z"/>
            </svg>
            <p className="empty-state-title">{t('pages.calibration.noSessions') || 'No calibration sessions found'}</p>
            <p className="empty-state-text">{t('pages.calibration.noSessionsHint') || 'Create a new session to get started'}</p>
          </div>
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th>{t('pages.calibration.name') || 'Session Name'}</th>
                <th>{t('pages.team.filters.year') || 'Year'}</th>
                <th>{t('pages.calibration.scope') || 'Scope'}</th>
                <th>{t('pages.calibration.participants') || 'Participants'}</th>
                <th>{t('pages.team.filters.status') || 'Status'}</th>
                <th>{t('pages.calibration.scheduledDate') || 'Date'}</th>
                <th className="actions-cell">{t('pages.myReviews.actions') || 'Actions'}</th>
              </tr>
            </thead>
            <tbody>
              {sessions.map((session) => (
                <tr
                  key={session.id}
                  onClick={() => handleRowClick(session.id)}
                  style={{ cursor: 'pointer' }}
                >
                  <td>
                    <strong>{session.name}</strong>
                    {session.description && (
                      <div style={{ fontSize: '0.75rem', color: '#666' }}>
                        {session.description.substring(0, 50)}
                        {session.description.length > 50 ? '...' : ''}
                      </div>
                    )}
                  </td>
                  <td>{session.year}</td>
                  <td>
                    <span className="status-badge" style={{ backgroundColor: '#f0f0f0', color: '#333' }}>
                      {t(`pages.calibration.scope.${toCamelCase(session.scopeType)}`) || session.scopeType}
                    </span>
                  </td>
                  <td>{session.participantCount || session.participants?.length || 0}</td>
                  <td>
                    <span
                      className="status-badge"
                      style={{
                        backgroundColor: getStatusColor(session.status),
                        color: 'white',
                      }}
                    >
                      {t(`pages.calibration.status.${toCamelCase(session.status)}`) || session.status}
                    </span>
                  </td>
                  <td>{formatDate(session.scheduledDate)}</td>
                  <td className="actions-cell" onClick={(e) => e.stopPropagation()}>
                    <div style={{ display: 'flex', gap: '6px' }}>
                      <Link
                        to={`/calibration/${session.id}`}
                        className="btn btn-sm btn-primary"
                      >
                        {t('pages.calibration.view') || 'View'}
                      </Link>
                      {session.status === 'COMPLETED' && (
                        <Link
                          to={`/calibration/${session.id}/report`}
                          className="btn btn-sm btn-secondary"
                        >
                          {t('pages.calibration.report') || 'Report'}
                        </Link>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
