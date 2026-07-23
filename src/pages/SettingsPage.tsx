import { useAuth } from '../context/AuthContext'

export default function SettingsPage() {
  const { requester } = useAuth()

  return (
    <div className="page-content">
      <div className="page-header">
        <div>
          <h1 className="page-title">Settings</h1>
          <p className="page-subtitle">Manage your account</p>
        </div>
      </div>
      <div className="brutal-grid brutal-grid--3col">
        <div className="brutal-stat-card">
          <span className="brutal-stat-card__icon">👤</span>
          <h2 className="brutal-stat-card__label">Username</h2>
          <p className="brutal-stat-card__value" style={{ fontSize: '1.25rem' }}>{requester?.username}</p>
        </div>
        <div className="brutal-stat-card">
          <span className="brutal-stat-card__icon">✉️</span>
          <h2 className="brutal-stat-card__label">Email</h2>
          <p className="brutal-stat-card__value" style={{ fontSize: '1.25rem' }}>{requester?.email}</p>
        </div>
        <div className="brutal-stat-card">
          <span className="brutal-stat-card__icon">🔑</span>
          <h2 className="brutal-stat-card__label">Role</h2>
          <p className="brutal-stat-card__value" style={{ fontSize: '1.25rem' }}>{requester?.userType}</p>
        </div>
      </div>
    </div>
  )
}
