import apiClient from './client'

export type RequesterInfo = {
  id: string
  firstName: string
  lastName: string
  username: string
  email: string
  userType: 'admin' | 'user'
}

export type LoginPayload = {
  email: string
  password: string
}

export type LoginResponse = {
  message: string
  user: RequesterInfo
}

export async function login(payload: LoginPayload): Promise<LoginResponse> {
  const { data } = await apiClient.post<LoginResponse>('/user/login', payload)
  return data
}

export async function logout(): Promise<void> {
  await apiClient.post('/user/logout')
}

export async function getProfile(): Promise<{ user: RequesterInfo }> {
  const { data } = await apiClient.get<{ user: RequesterInfo }>('/user/profile')
  return data
}

// ── Invite ──

export type InviteUserPayload = {
  firstName: string
  lastName: string
  username: string
  email: string
  userType: 'admin' | 'user'
}

export type InviteUserResponse = {
  message: string
  inviteLink: string
  invite: {
    id: string
    firstName: string
    lastName: string
    username: string
    email: string
    userType: string
    expiresAt: string
  }
}

export async function inviteUser(payload: InviteUserPayload): Promise<InviteUserResponse> {
  const { data } = await apiClient.post<InviteUserResponse>('/user/invite', payload)
  return data
}

// ── Register (accept invite) ──

export type InviteInfo = {
  firstName: string
  lastName: string
  username: string
  email: string
  userType: string
}

export async function getInviteInfo(token: string): Promise<{ invite: InviteInfo }> {
  const { data } = await apiClient.get<{ invite: InviteInfo }>(`/user/invite/${token}`)
  return data
}

export type RegisterPayload = {
  token: string
  password: string
}

export type RegisterResponse = {
  message: string
  user: RequesterInfo
}

export async function registerUser(payload: RegisterPayload): Promise<RegisterResponse> {
  const { data } = await apiClient.post<RegisterResponse>('/user/register', payload)
  return data
}

// ── Invites list ──

export type InviteRecord = {
  id: string
  firstName: string
  lastName: string
  username: string
  email: string
  userType: string
  accepted: boolean
  expiresAt: string
  createdAt: string
}

export async function getInvites(): Promise<{ invites: InviteRecord[] }> {
  const { data } = await apiClient.get<{ invites: InviteRecord[] }>('/user/invites')
  return data
}

// ── Activity log ──

export type ActivityRecord = {
  _id: string
  user: { _id: string; firstName: string; lastName: string; username: string }
  action: 'created' | 'updated' | 'deleted' | 'followed_up'
  entity: 'lead' | 'project'
  entityId: string
  entityName: string
  changes: Record<string, unknown> | null
  createdAt: string
}

export type ActivityListResponse = {
  activities: ActivityRecord[]
  pagination: { total: number; page: number; limit: number; totalPages: number }
}

export type ActivityListParams = {
  page?: number
  limit?: number
  entity?: string
  action?: string
}

export async function getActivities(params?: ActivityListParams): Promise<ActivityListResponse> {
  const { data } = await apiClient.get<ActivityListResponse>('/user/activities', { params })
  return data
}
