import { NavLink } from 'react-router-dom';

export function SidebarItem({ to, icon, label, collapsed }) {
  return (
    <NavLink
      to={to}
      className={({ isActive }) => `sidebar-item ${isActive ? 'active' : ''}`}
      title={collapsed ? label : undefined}
    >
      <span className="sidebar-item-icon" aria-hidden="true">
        {icon}
      </span>
      {!collapsed && <span className="sidebar-item-label">{label}</span>}
    </NavLink>
  );
}
