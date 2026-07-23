import apiClient from './client'

export const LEAD_STATUSES = ['Pending', 'Started', 'On Hold', 'Completed', 'Closed'] as const
export type LeadStatus = typeof LEAD_STATUSES[number]

export type Lead = {
  _id: string
  clientName: string
  organizationName: string
  location: string
  businessType: string
  phone: string
  pincode: string
  budget: number
  amount: number
  status: LeadStatus
  timeline: string
  description: string
  statusChangeReason?: string
  startedAt?: string
  completedAt?: string
  user: { _id: string; firstName: string; lastName: string; username: string }
  createdAt: string
  updatedAt: string
}

export type LeadListResponse = {
  leads: Lead[]
  pagination: { total: number; page: number; limit: number; totalPages: number }
}

export type LeadListParams = {
  page?: number
  limit?: number
  search?: string
  status?: LeadStatus
}

export type UpdateLeadPayload = Partial<{
  clientName: string
  organizationName: string
  location: string
  businessType: string
  phone: string
  pincode: string
  budget: number
  amount: number
  status: LeadStatus
  timeline: string
  description: string
  statusChangeReason: string
}>

export async function getLeads(params?: LeadListParams): Promise<LeadListResponse> {
  const { data } = await apiClient.get<LeadListResponse>('/projects', { params })
  return data
}

export async function updateLead(id: string, payload: UpdateLeadPayload): Promise<Lead> {
  const { data } = await apiClient.patch<{ lead: Lead }>(`/projects/${id}`, payload)
  return data.lead
}

export async function deleteLead(id: string): Promise<void> {
  await apiClient.delete(`/projects/${id}`)
}
