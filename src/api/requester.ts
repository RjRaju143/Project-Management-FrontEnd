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
