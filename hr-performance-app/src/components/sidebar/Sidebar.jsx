import { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { useLanguage } from '../../contexts/LanguageContext';
import { SidebarSection } from './SidebarSection';
import { SidebarItem } from './SidebarItem';
import { UserProfile } from './UserProfile';
import { OpCoSelector } from './OpCoSelector';
import { ManagerGuard, HRGuard, AdminGuard } from '../ProtectedRoute';
import './Sidebar.css';

const STORAGE_KEY = 'tss-ppm-sidebar-collapsed';

// Icon components for menu items
const icons = {
  dashboard: (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor">
      <path d="M3 13h8V3H3v10zm0 8h8v-6H3v6zm10 0h8V11h-8v10zm0-18v6h8V3h-8z"/>
    </svg>
  ),
  myReviews: (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor">
      <path d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm-5 14H7v-2h7v2zm3-4H7v-2h10v2zm0-4H7V7h10v2z"/>
    </svg>
  ),
  history: (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor">
      <path d="M13 3c-4.97 0-9 4.03-9 9H1l3.89 3.89.07.14L9 12H6c0-3.87 3.13-7 7-7s7 3.13 7 7-3.13 7-7 7c-1.93 0-3.68-.79-4.94-2.06l-1.42 1.42C8.27 19.99 10.51 21 13 21c4.97 0 9-4.03 9-9s-4.03-9-9-9zm-1 5v5l4.28 2.54.72-1.21-3.5-2.08V8H12z"/>
    </svg>
  ),
  team: (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor">
      <path d="M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5c-1.66 0-3 1.34-3 3s1.34 3 3 3zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5C6.34 5 5 6.34 5 8s1.34 3 3 3zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5c0-2.33-4.67-3.5-7-3.5zm8 0c-.29 0-.62.02-.97.05 1.16.84 1.97 1.97 1.97 3.45V19h6v-2.5c0-2.33-4.67-3.5-7-3.5z"/>
    </svg>
  ),
  approvals: (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor">
      <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/>
    </svg>
  ),
  grid: (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor">
      <path d="M3 3v8h8V3H3zm6 6H5V5h4v4zm-6 4v8h8v-8H3zm6 6H5v-4h4v4zm4-16v8h8V3h-8zm6 6h-4V5h4v4zm-6 4v8h8v-8h-8zm6 6h-4v-4h4v4z"/>
    </svg>
  ),
  allReviews: (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor">
      <path d="M4 6H2v14c0 1.1.9 2 2 2h14v-2H4V6zm16-4H8c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zm-1 9h-4v4h-2v-4H9V9h4V5h2v4h4v2z"/>
    </svg>
  ),
  calibration: (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor">
      <path d="M12 3c-4.97 0-9 4.03-9 9s4.03 9 9 9c.83 0 1.5-.67 1.5-1.5 0-.39-.15-.74-.39-1.01-.23-.26-.38-.61-.38-.99 0-.83.67-1.5 1.5-1.5H16c2.76 0 5-2.24 5-5 0-4.42-4.03-8-9-8zm-5.5 9c-.83 0-1.5-.67-1.5-1.5S5.67 9 6.5 9 8 9.67 8 10.5 7.33 12 6.5 12zm3-4C8.67 8 8 7.33 8 6.5S8.67 5 9.5 5s1.5.67 1.5 1.5S10.33 8 9.5 8zm5 0c-.83 0-1.5-.67-1.5-1.5S13.67 5 14.5 5s1.5.67 1.5 1.5S15.33 8 14.5 8zm3 4c-.83 0-1.5-.67-1.5-1.5S16.67 9 17.5 9s1.5.67 1.5 1.5-.67 1.5-1.5 1.5z"/>
    </svg>
  ),
  analytics: (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor">
      <path d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zM9 17H7v-7h2v7zm4 0h-2V7h2v10zm4 0h-2v-4h2v4z"/>
    </svg>
  ),
  users: (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor">
      <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/>
    </svg>
  ),
  opcos: (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor">
      <path d="M12 7V3H2v18h20V7H12zM6 19H4v-2h2v2zm0-4H4v-2h2v2zm0-4H4V9h2v2zm0-4H4V5h2v2zm4 12H8v-2h2v2zm0-4H8v-2h2v2zm0-4H8V9h2v2zm0-4H8V5h2v2zm10 12h-8v-2h2v-2h-2v-2h2v-2h-2V9h8v10zm-2-8h-2v2h2v-2zm0 4h-2v2h2v-2z"/>
    </svg>
  ),
  settings: (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor">
      <path d="M19.14 12.94c.04-.31.06-.63.06-.94 0-.31-.02-.63-.06-.94l2.03-1.58c.18-.14.23-.41.12-.61l-1.92-3.32c-.12-.22-.37-.29-.59-.22l-2.39.96c-.5-.38-1.03-.7-1.62-.94l-.36-2.54c-.04-.24-.24-.41-.48-.41h-3.84c-.24 0-.43.17-.47.41l-.36 2.54c-.59.24-1.13.57-1.62.94l-2.39-.96c-.22-.08-.47 0-.59.22L2.74 8.87c-.12.21-.08.47.12.61l2.03 1.58c-.04.31-.06.63-.06.94s.02.63.06.94l-2.03 1.58c-.18.14-.23.41-.12.61l1.92 3.32c.12.22.37.29.59.22l2.39-.96c.5.38 1.03.7 1.62.94l.36 2.54c.05.24.24.41.48.41h3.84c.24 0 .44-.17.47-.41l.36-2.54c.59-.24 1.13-.56 1.62-.94l2.39.96c.22.08.47 0 .59-.22l1.92-3.32c.12-.22.07-.47-.12-.61l-2.01-1.58zM12 15.6c-1.98 0-3.6-1.62-3.6-3.6s1.62-3.6 3.6-3.6 3.6 1.62 3.6 3.6-1.62 3.6-3.6 3.6z"/>
    </svg>
  ),
  collapse: (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor">
      <path d="M15.41 16.59L10.83 12l4.58-4.59L14 6l-6 6 6 6 1.41-1.41z"/>
    </svg>
  ),
  expand: (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor">
      <path d="M8.59 16.59L13.17 12 8.59 7.41 10 6l6 6-6 6-1.41-1.41z"/>
    </svg>
  ),
};

export function Sidebar({ isOpen, onClose }) {
  const { isAuthenticated, user } = useAuth();
  const { t } = useLanguage();
  const [collapsed, setCollapsed] = useState(() => {
    const stored = localStorage.getItem(STORAGE_KEY);
    return stored === 'true';
  });

  // Save collapsed state to localStorage
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, collapsed.toString());
  }, [collapsed]);

  // Close mobile sidebar when navigating
  const handleItemClick = () => {
    if (window.innerWidth < 768 && onClose) {
      onClose();
    }
  };

  // Close mobile sidebar on Escape key
  useEffect(() => {
    const handleEscape = (e) => {
      if (e.key === 'Escape' && isOpen) {
        onClose?.();
      }
    };

    document.addEventListener('keydown', handleEscape);
    return () => document.removeEventListener('keydown', handleEscape);
  }, [isOpen, onClose]);

  if (!isAuthenticated || !user) {
    return null;
  }

  const sidebarClass = `sidebar ${collapsed ? 'collapsed' : ''} ${isOpen ? 'mobile-open' : ''}`;

  return (
    <>
      {/* Mobile overlay */}
      {isOpen && <div className="sidebar-overlay" onClick={onClose} />}

      <aside className={sidebarClass} aria-label="Main navigation">
        <div className="sidebar-content">
          {/* OpCo Selector - only for multi-OpCo users */}
          <OpCoSelector collapsed={collapsed} />

          {/* MAIN section - all users */}
          <SidebarSection title={t('sidebar.main')} collapsed={collapsed}>
            <div onClick={handleItemClick}>
              <SidebarItem
                to="/my-reviews"
                icon={icons.myReviews}
                label={t('nav.myReviews')}
                collapsed={collapsed}
              />
            </div>
            <div onClick={handleItemClick}>
              <SidebarItem
                to="/history"
                icon={icons.history}
                label={t('nav.history')}
                collapsed={collapsed}
              />
            </div>
          </SidebarSection>

          {/* MANAGER section */}
          <ManagerGuard>
            <SidebarSection title={t('sidebar.manager')} collapsed={collapsed}>
              <div onClick={handleItemClick}>
                <SidebarItem
                  to="/team"
                  icon={icons.team}
                  label={t('nav.team')}
                  collapsed={collapsed}
                />
              </div>
              <div onClick={handleItemClick}>
                <SidebarItem
                  to="/approvals"
                  icon={icons.approvals}
                  label={t('nav.approvals')}
                  collapsed={collapsed}
                />
              </div>
            </SidebarSection>
          </ManagerGuard>

          {/* HR section */}
          <HRGuard>
            <SidebarSection title={t('sidebar.hr')} collapsed={collapsed}>
              <div onClick={handleItemClick}>
                <SidebarItem
                  to="/hr/reviews"
                  icon={icons.allReviews}
                  label={t('nav.allReviews')}
                  collapsed={collapsed}
                />
              </div>
              <div onClick={handleItemClick}>
                <SidebarItem
                  to="/analytics"
                  icon={icons.analytics}
                  label={t('nav.analytics')}
                  collapsed={collapsed}
                />
              </div>
              <div onClick={handleItemClick}>
                <SidebarItem
                  to="/calibration"
                  icon={icons.calibration}
                  label={t('nav.calibration')}
                  collapsed={collapsed}
                />
              </div>
            </SidebarSection>
          </HRGuard>

          {/* ADMIN section */}
          <AdminGuard>
            <SidebarSection title={t('sidebar.admin')} collapsed={collapsed}>
              <div onClick={handleItemClick}>
                <SidebarItem
                  to="/admin/users"
                  icon={icons.users}
                  label={t('admin.nav.users')}
                  collapsed={collapsed}
                />
              </div>
              <div onClick={handleItemClick}>
                <SidebarItem
                  to="/admin/opcos"
                  icon={icons.opcos}
                  label={t('sidebar.opcosBUs')}
                  collapsed={collapsed}
                />
              </div>
              <div onClick={handleItemClick}>
                <SidebarItem
                  to="/admin/settings"
                  icon={icons.settings}
                  label={t('admin.nav.settings')}
                  collapsed={collapsed}
                />
              </div>
            </SidebarSection>
          </AdminGuard>
        </div>

        <div className="sidebar-footer">
          <UserProfile collapsed={collapsed} />

          {/* Collapse toggle - desktop only */}
          <button
            className="sidebar-toggle"
            onClick={() => setCollapsed(!collapsed)}
            aria-label={collapsed ? t('sidebar.expand') : t('sidebar.collapse')}
            title={collapsed ? t('sidebar.expand') : t('sidebar.collapse')}
          >
            {collapsed ? icons.expand : icons.collapse}
          </button>
        </div>
      </aside>
    </>
  );
}

export default Sidebar;
