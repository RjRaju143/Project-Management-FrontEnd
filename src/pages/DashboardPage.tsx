import { useAuth } from '../context/AuthContext'

export default function DashboardPage() {
  const { requester } = useAuth()

  return (
    <div className="page-content">
      <div className="page-header">
        <div>
          <h1 className="page-title">Welcome back, {requester?.firstName}! 👋</h1>
          <p className="page-subtitle">
            Logged in as <strong>@{requester?.username}</strong> · {requester?.email}
          </p>
        </div>
      </div>

      <div className="brutal-grid brutal-grid--3col">
        {(['Clients', 'Projects', 'Invoices'] as const).map((item) => (
          <div key={item} className="brutal-stat-card">
            <span className="brutal-stat-card__icon">
              {item === 'Clients' ? '👥' : item === 'Projects' ? '📁' : '🧾'}
            </span>
            <h2 className="brutal-stat-card__label">{item}</h2>
            <p className="brutal-stat-card__value">0</p>
            <p className="brutal-stat-card__hint">Coming soon</p>
          </div>
        ))}
      </div>
    </div>
  )
}
