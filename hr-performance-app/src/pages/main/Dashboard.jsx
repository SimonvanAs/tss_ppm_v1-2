import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../../contexts/LanguageContext';
import { useAuth } from '../../contexts/AuthContext';
import { reviewsApi, usersApi } from '../../services/api';
import '../Pages.css';

export function Dashboard() {
  const { t } = useLanguage();
  const { user, hasRole } = useAuth();
  const [stats, setStats] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      setIsLoading(true);
      setError(null);

      const dashboardStats = {
        myReviews: { total: 0, pending: 0, completed: 0 },
        team: { total: 0, pendingApprovals: 0 },
      };

      // Load user's own reviews
      const myReviews = await reviewsApi.list({ employeeId: user?.id });
      const reviews = myReviews.reviews || [];
      dashboardStats.myReviews.total = reviews.length;
      dashboardStats.myReviews.completed = reviews.filter(r => r.status === 'COMPLETED').length;
      dashboardStats.myReviews.pending = reviews.filter(r =>
        ['DRAFT', 'PENDING_EMPLOYEE_SIGNATURE', 'PENDING_MANAGER_SIGNATURE'].includes(r.status)
      ).length;

      // Load team data for managers
      if (hasRole('MANAGER') || hasRole('HR') || hasRole('ADMIN')) {
        try {
          const teamData = await usersApi.list({ managerId: user?.id });
          dashboardStats.team.total = teamData.data?.length || 0;
        } catch {
          // Not a manager or no team
        }
      }

      setStats(dashboardStats);
    } catch (err) {
      console.error('Failed to load dashboard:', err);
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  if (isLoading) {
    return (
      <div className="page">
        <div className="loading-state">
          <div className="loading-spinner-small"></div>
          <p>{t('common.loading') || 'Loading...'}</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="page">
        <div className="card">
          <div className="empty-state">
            <p className="empty-state-title">{t('common.error') || 'Error'}</p>
            <p className="empty-state-text">{error}</p>
            <button className="btn btn-primary" onClick={loadDashboardData}>
              {t('common.retry') || 'Retry'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="page">
      <div className="page-header">
        <h1 className="page-title">{t('dashboard.welcome') || 'Welcome'}, {user?.name || user?.firstName}</h1>
        <p className="page-subtitle">{t('dashboard.subtitle') || 'Your performance management overview'}</p>
      </div>

      {/* Quick Stats */}
      <div className="stats-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px', marginBottom: '24px' }}>
        <div className="card stat-card">
          <div className="stat-value">{stats?.myReviews?.total || 0}</div>
          <div className="stat-label">{t('dashboard.totalReviews') || 'Total Reviews'}</div>
        </div>
        <div className="card stat-card">
          <div className="stat-value">{stats?.myReviews?.pending || 0}</div>
          <div className="stat-label">{t('dashboard.pendingReviews') || 'Pending'}</div>
        </div>
        <div className="card stat-card">
          <div className="stat-value">{stats?.myReviews?.completed || 0}</div>
          <div className="stat-label">{t('dashboard.completedReviews') || 'Completed'}</div>
        </div>
        {(hasRole('MANAGER') || hasRole('HR') || hasRole('ADMIN')) && (
          <div className="card stat-card">
            <div className="stat-value">{stats?.team?.total || 0}</div>
            <div className="stat-label">{t('dashboard.teamMembers') || 'Team Members'}</div>
          </div>
        )}
      </div>

      {/* Quick Actions */}
      <div className="card">
        <div className="card-header">
          <h3 className="card-title">{t('dashboard.quickActions') || 'Quick Actions'}</h3>
        </div>
        <div className="quick-actions" style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', padding: '16px' }}>
          <Link to="/my-reviews" className="btn btn-primary">
            <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor">
              <path d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm-5 14H7v-2h7v2zm3-4H7v-2h10v2zm0-4H7V7h10v2z"/>
            </svg>
            {t('dashboard.viewMyReviews') || 'View My Reviews'}
          </Link>
          <Link to="/history" className="btn btn-secondary">
            <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor">
              <path d="M13 3c-4.97 0-9 4.03-9 9H1l3.89 3.89.07.14L9 12H6c0-3.87 3.13-7 7-7s7 3.13 7 7-3.13 7-7 7c-1.93 0-3.68-.79-4.94-2.06l-1.42 1.42C8.27 19.99 10.51 21 13 21c4.97 0 9-4.03 9-9s-4.03-9-9-9z"/>
            </svg>
            {t('dashboard.viewHistory') || 'View History'}
          </Link>
          {(hasRole('MANAGER') || hasRole('HR') || hasRole('ADMIN')) && (
            <>
              <Link to="/team" className="btn btn-secondary">
                <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor">
                  <path d="M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5c-1.66 0-3 1.34-3 3s1.34 3 3 3zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5C6.34 5 5 6.34 5 8s1.34 3 3 3zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5c0-2.33-4.67-3.5-7-3.5z"/>
                </svg>
                {t('dashboard.viewTeam') || 'View Team'}
              </Link>
              <Link to="/approvals" className="btn btn-secondary">
                <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor">
                  <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/>
                </svg>
                {t('dashboard.approvals') || 'Approvals'}
              </Link>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
