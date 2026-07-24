import apiClient from './client'

export type StatusCount = {
  _id: string
  count: number
}

export type MonthCount = {
  _id: { year: number; month: number }
  count: number
}

export type BudgetInfo = {
  totalBudget: number
  totalAmount: number
}

export type DashboardStats = {
  leads: {
    total: number
    byStatus: StatusCount[]
    perMonth: MonthCount[]
    budget: BudgetInfo
  }
  projects: {
    total: number
    byStatus: StatusCount[]
    perMonth: MonthCount[]
    budget: BudgetInfo
  }
}

export async function getDashboardStats(): Promise<DashboardStats> {
  const { data } = await apiClient.get<DashboardStats>('/dashboard/stats')
  return data
}
