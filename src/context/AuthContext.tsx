import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import type { RequesterInfo } from '../api/requester'
import { getProfile, logout as logoutApi } from '../api/requester'

type AuthContextValue = {
  requester: RequesterInfo | null
  isAuthenticated: boolean
  isLoading: boolean
  setRequester: (requester: RequesterInfo) => void
  logout: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [requester, setRequesterState] = useState<RequesterInfo | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  // On mount, check if session is still valid by calling profile API
  useEffect(() => {
    getProfile()
      .then(({ user: r }) => {
        setRequesterState({
          id: (r as unknown as { _id?: string })._id || r.id,
          firstName: r.firstName,
          lastName: r.lastName,
          username: r.username,
          email: r.email,
          userType: r.userType,
        })
      })
      .catch(() => {
        setRequesterState(null)
      })
      .finally(() => setIsLoading(false))
  }, [])

  const setRequester = useCallback((r: RequesterInfo) => {
    setRequesterState(r)
  }, [])

  const logout = useCallback(async () => {
    try { await logoutApi() } catch { /* ignore */ }
    setRequesterState(null)
  }, [])

  return (
    <AuthContext.Provider
      value={{ requester, isAuthenticated: !!requester, isLoading, setRequester, logout }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
