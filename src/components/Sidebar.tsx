import { useState } from 'react'
import { NavLink } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { useNavigate } from 'react-router-dom'

type NavItem = {
  to: string
  label: string
  icon: string
}

const NAV_ITEMS: NavItem[] = [
  { to: '/dashboard', label: 'Dashboard', icon: '⊞' },
  { to: '/clients',   label: 'Lead Management', icon: '👥' },
  { to: '/leads',     label: 'Project Management', icon: '◎' },
]

export default function Sidebar() {
  const { requester, logout } = useAuth()
  const { showToast } = useToast()
  const navigate = useNavigate()
  const [collapsed, setCollapsed] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)

  async function handleLogout() {
    await logout()
    showToast('You have been signed out.', 'info')
    navigate('/login', { replace: true })
  }

  return (
    <aside className={`sidebar${collapsed ? ' sidebar--collapsed' : ''}`}>
      {/* Logo */}
      <div className="sidebar__logo">
        <span className="brutal-logo__icon">◈</span>
        {!collapsed && <span className="brutal-logo__text">FreelancerCRM</span>}
      </div>

      {/* Collapse toggle */}
      <button
        className="sidebar__collapse-btn"
        onClick={() => setCollapsed((c) => !c)}
        aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
      >
        {collapsed ? '»' : '«'}
      </button>

      {/* Nav */}
      <nav className="sidebar__nav" aria-label="Main navigation">
        {NAV_ITEMS.map(({ to, label, icon }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              `sidebar__link${isActive ? ' sidebar__link--active' : ''}`
            }
          >
            <span className="sidebar__icon" aria-hidden="true">{icon}</span>
            {!collapsed && <span className="sidebar__label">{label}</span>}
          </NavLink>
        ))}
      </nav>

      {/* User + profile menu at bottom */}
      <div className="sidebar__footer">
        <div className="sidebar__user" onClick={() => setMenuOpen((m) => !m)} role="button" tabIndex={0} aria-label="Profile menu">
          <div className="brutal-avatar brutal-avatar--sm" aria-hidden="true">
            {requester?.firstName?.[0]?.toUpperCase()}
            {requester?.lastName?.[0]?.toUpperCase()}
          </div>
          {!collapsed && (
            <span className="sidebar__username">
              {requester?.username}
            </span>
          )}
        </div>
        {menuOpen && (
          <div className="sidebar__menu">
            <button className="sidebar__menu-item" onClick={() => { setMenuOpen(false); navigate('/settings') }}>
              ⚙ Settings
            </button>
            <button className="sidebar__menu-item sidebar__menu-item--danger" onClick={() => { setMenuOpen(false); handleLogout() }}>
              ⏻ Sign Out
            </button>
          </div>
        )}
      </div>
    </aside>
  )
}
