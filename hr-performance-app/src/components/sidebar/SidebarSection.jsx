export function SidebarSection({ title, collapsed, children }) {
  return (
    <div className="sidebar-section">
      {!collapsed && <div className="sidebar-section-title">{title}</div>}
      <div className="sidebar-section-items">
        {children}
      </div>
    </div>
  );
}
