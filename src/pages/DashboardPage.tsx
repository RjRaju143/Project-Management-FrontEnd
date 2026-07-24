import {
  ArcElement,
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  Filler,
  Legend,
  LinearScale,
  LineElement,
  PointElement,
  Title,
  Tooltip,
} from 'chart.js'
import { useCallback, useEffect, useState } from 'react'
import { Bar, Doughnut, Line } from 'react-chartjs-2'
import { getDashboardStats } from '../api/dashboard'
import type { DashboardStats } from '../api/dashboard'
import { useAuth } from '../context/AuthContext'

// Register Chart.js components
ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  LineElement,
  PointElement,
  ArcElement,
  Filler,
  Title,
  Tooltip,
  Legend,
)

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

const LEAD_STATUS_COLORS: Record<string, string> = {
  Inactive: '#9ca3af',
  Active: '#22c55e',
  Proposed: '#3b82f6',
  'On Hold': '#eab308',
  Started: '#a855f7',
  Closed: '#ef4444',
}

const PROJECT_STATUS_COLORS: Record<string, string> = {
  Pending: '#3b82f6',
  Started: '#22c55e',
  'On Hold': '#eab308',
  Completed: '#a855f7',
  Closed: '#ef4444',
}

function formatCurrency(n: number) {
  if (n >= 10000000) {
    return `₹${(n / 10000000).toFixed(2)} Cr`
  }
  if (n >= 100000) {
    return `₹${(n / 100000).toFixed(2)} L`
  }
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(n)
}

export default function DashboardPage() {
  const { requester } = useAuth()
  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  const fetchStats = useCallback(async () => {
    setIsLoading(true)
    try {
      const data = await getDashboardStats()
      setStats(data)
    } catch {
      // silently fail
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => { fetchStats() }, [fetchStats])

  // Build chart data for lead status doughnut
  const leadStatusData = {
    labels: stats?.leads.byStatus.map((s) => s._id) ?? [],
    datasets: [{
      data: stats?.leads.byStatus.map((s) => s.count) ?? [],
      backgroundColor: stats?.leads.byStatus.map((s) => LEAD_STATUS_COLORS[s._id] ?? '#6b7280') ?? [],
      borderWidth: 2,
      borderColor: '#fff',
    }],
  }

  // Build chart data for project status doughnut
  const projectStatusData = {
    labels: stats?.projects.byStatus.map((s) => s._id) ?? [],
    datasets: [{
      data: stats?.projects.byStatus.map((s) => s.count) ?? [],
      backgroundColor: stats?.projects.byStatus.map((s) => PROJECT_STATUS_COLORS[s._id] ?? '#6b7280') ?? [],
      borderWidth: 2,
      borderColor: '#fff',
    }],
  }

  // Build monthly trend line chart
  const monthLabels = getLastSixMonthLabels()

  const leadsMonthlyData = mapMonthlyData(stats?.leads.perMonth ?? [], monthLabels)
  const projectsMonthlyData = mapMonthlyData(stats?.projects.perMonth ?? [], monthLabels)

  const monthlyTrendData = {
    labels: monthLabels.map((m) => `${MONTH_NAMES[m.month - 1]} ${m.year}`),
    datasets: [
      {
        label: 'Leads',
        data: leadsMonthlyData,
        borderColor: '#3b82f6',
        backgroundColor: 'rgba(59, 130, 246, 0.1)',
        fill: true,
        tension: 0.3,
        pointRadius: 5,
        pointHoverRadius: 8,
        pointBackgroundColor: '#3b82f6',
      },
      {
        label: 'Projects',
        data: projectsMonthlyData,
        borderColor: '#a855f7',
        backgroundColor: 'rgba(168, 85, 247, 0.1)',
        fill: true,
        tension: 0.3,
        pointRadius: 5,
        pointHoverRadius: 8,
        pointBackgroundColor: '#a855f7',
      },
    ],
  }

  // Budget comparison bar chart
  const budgetData = {
    labels: ['Leads', 'Projects'],
    datasets: [
      {
        label: 'Total Budget',
        data: [stats?.leads.budget.totalBudget ?? 0, stats?.projects.budget.totalBudget ?? 0],
        backgroundColor: 'rgba(59, 130, 246, 0.7)',
        borderColor: '#3b82f6',
        borderWidth: 2,
      },
      {
        label: 'Total Amount',
        data: [stats?.leads.budget.totalAmount ?? 0, stats?.projects.budget.totalAmount ?? 0],
        backgroundColor: 'rgba(34, 197, 94, 0.7)',
        borderColor: '#22c55e',
        borderWidth: 2,
      },
    ],
  }

  const doughnutOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { position: 'bottom' as const, labels: { padding: 16, usePointStyle: true } },
    },
  }

  const lineOptions = {
    responsive: true,
    maintainAspectRatio: false,
    interaction: {
      mode: 'index' as const,
      intersect: false,
    },
    plugins: {
      legend: { position: 'top' as const, labels: { usePointStyle: true } },
      title: { display: true, text: 'Monthly Trend (Last 6 Months)', font: { size: 14, weight: 'bold' as const } },
      tooltip: { enabled: true },
    },
    scales: {
      y: { beginAtZero: true, ticks: { stepSize: 1 } },
    },
  }

  const barOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { position: 'top' as const, labels: { usePointStyle: true } },
      title: { display: true, text: 'Budget vs Amount', font: { size: 14, weight: 'bold' as const } },
    },
    scales: {
      y: { beginAtZero: true },
    },
  }

  if (isLoading) {
    return (
      <div className="page-content">
        <div className="page-header">
          <div>
            <h1 className="page-title">Dashboard</h1>
            <p className="page-subtitle">Loading stats…</p>
          </div>
        </div>
        <div className="table-loading"><div className="brutal-spinner" /><span>Loading dashboard…</span></div>
      </div>
    )
  }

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

      {/* Summary Cards */}
      <div className="brutal-grid brutal-grid--4col">
        <div className="brutal-stat-card">
          <span className="brutal-stat-card__icon">👥</span>
          <h2 className="brutal-stat-card__label">Total Leads</h2>
          <p className="brutal-stat-card__value">{stats?.leads.total ?? 0}</p>
        </div>
        <div className="brutal-stat-card">
          <span className="brutal-stat-card__icon">📁</span>
          <h2 className="brutal-stat-card__label">Total Projects</h2>
          <p className="brutal-stat-card__value">{stats?.projects.total ?? 0}</p>
        </div>
        <div className="brutal-stat-card">
          <span className="brutal-stat-card__icon">💰</span>
          <h2 className="brutal-stat-card__label">Leads Budget</h2>
          <p className="brutal-stat-card__value">{formatCurrency(stats?.leads.budget.totalBudget ?? 0)}</p>
        </div>
        <div className="brutal-stat-card">
          <span className="brutal-stat-card__icon">💸</span>
          <h2 className="brutal-stat-card__label">Projects Budget</h2>
          <p className="brutal-stat-card__value">{formatCurrency(stats?.projects.budget.totalBudget ?? 0)}</p>
        </div>
      </div>

      {/* Charts Row 1: Status Doughnuts */}
      <div className="brutal-grid brutal-grid--2col" style={{ marginTop: '2rem' }}>
        <div className="brutal-chart-card">
          <h3 className="brutal-chart-card__title">Leads by Status</h3>
          <div className="brutal-chart-card__body">
            {(stats?.leads.byStatus.length ?? 0) > 0 ? (
              <Doughnut data={leadStatusData} options={doughnutOptions} />
            ) : (
              <p className="brutal-chart-card__empty">No lead data yet</p>
            )}
          </div>
        </div>
        <div className="brutal-chart-card">
          <h3 className="brutal-chart-card__title">Projects by Status</h3>
          <div className="brutal-chart-card__body">
            {(stats?.projects.byStatus.length ?? 0) > 0 ? (
              <Doughnut data={projectStatusData} options={doughnutOptions} />
            ) : (
              <p className="brutal-chart-card__empty">No project data yet</p>
            )}
          </div>
        </div>
      </div>

      {/* Charts Row 2: Line + Bar */}
      <div className="brutal-grid brutal-grid--2col" style={{ marginTop: '2rem' }}>
        <div className="brutal-chart-card">
          <div className="brutal-chart-card__body brutal-chart-card__body--tall">
            <Line data={monthlyTrendData} options={lineOptions} />
          </div>
        </div>
        <div className="brutal-chart-card">
          <div className="brutal-chart-card__body brutal-chart-card__body--tall">
            <Bar data={budgetData} options={barOptions} />
          </div>
        </div>
      </div>
    </div>
  )
}

// Helper: get labels for last 6 months
function getLastSixMonthLabels(): { year: number; month: number }[] {
  const labels: { year: number; month: number }[] = []
  const now = new Date()
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
    labels.push({ year: d.getFullYear(), month: d.getMonth() + 1 })
  }
  return labels
}

// Helper: map monthly aggregation to chart data array
function mapMonthlyData(
  perMonth: { _id: { year: number; month: number }; count: number }[],
  labels: { year: number; month: number }[],
): number[] {
  return labels.map((label) => {
    const match = perMonth.find((m) => m._id.year === label.year && m._id.month === label.month)
    return match?.count ?? 0
  })
}
