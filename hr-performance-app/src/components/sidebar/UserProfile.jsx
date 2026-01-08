import { useAuth } from '../../contexts/AuthContext';

export function UserProfile({ collapsed }) {
  const { user, logout } = useAuth();

  if (!user) return null;

  const initials = user.displayName
    ? user.displayName.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)
    : user.email?.[0]?.toUpperCase() || '?';

  return (
    <div className={`sidebar-user-profile ${collapsed ? 'collapsed' : ''}`}>
      <div className="sidebar-user-avatar" title={user.displayName || user.email}>
        {initials}
      </div>
      {!collapsed && (
        <div className="sidebar-user-info">
          <span className="sidebar-user-name">{user.displayName || user.email}</span>
          <span className="sidebar-user-role">{user.role}</span>
        </div>
      )}
      <button
        className="sidebar-logout-btn"
        onClick={() => logout()}
        title="Logout"
        aria-label="Logout"
      >
        <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor">
          <path d="M17 7l-1.41 1.41L18.17 11H8v2h10.17l-2.58 2.58L17 17l5-5zM4 5h8V3H4c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h8v-2H4V5z"/>
        </svg>
      </button>
    </div>
  );
}
