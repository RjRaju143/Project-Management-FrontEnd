import apiClient from './client'

export const CLIENT_STATUSES = ['Inactive', 'Active', 'Proposed', 'On Hold', 'Started', 'Closed'] as const
export type ClientStatus = typeof CLIENT_STATUSES[number]

export type ClientRecord = {
  _id: string
  clientName: string
  organizationName: string
  location: string
  businessType: string
  phone: string
  pincode: string
  budget: number
  amount: number
  status: ClientStatus
  timeline: string
  description: string
  followedUp: boolean
  user: { _id: string; firstName: string; lastName: string; username: string }
  createdAt: string
  updatedAt: string
}

export type ClientListResponse = {
  clients: ClientRecord[]
  pagination: { total: number; page: number; limit: number; totalPages: number }
}

export type ClientListParams = {
  page?: number
  limit?: number
  search?: string
  status?: ClientStatus
}

export type CreateClientPayload = {
  clientName: string
  organizationName: string
  location: string
  businessType: string
  phone: string
  pincode: string
  budget: number
  amount: number
  status?: ClientStatus
  timeline: string
  description?: string
}

export type UpdateClientPayload = Partial<CreateClientPayload>

export async function getClients(params?: ClientListParams): Promise<ClientListResponse> {
  const { data } = await apiClient.get<ClientListResponse>('/leads', { params })
  return data
}

export async function createClient(payload: CreateClientPayload): Promise<ClientRecord> {
  const { data } = await apiClient.post<{ client: ClientRecord }>('/leads', payload)
  return data.client
}

export async function updateClient(id: string, payload: UpdateClientPayload): Promise<ClientRecord> {
  const { data } = await apiClient.patch<{ client: ClientRecord }>(`/leads/${id}`, payload)
  return data.client
}

export async function deleteClient(id: string): Promise<void> {
  await apiClient.delete(`/leads/${id}`)
}

export async function followUpClient(clientId: string): Promise<void> {
  await apiClient.post(`/leads/${clientId}/followup`)
}
