import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { api, ApiError } from '../lib/api'

export interface Member {
  id: string
  email: string
  studentId: string | null
  department: string | null
  name: string | null
  status: '학회원' | '임원진' | '관리자'
  profileComplete: boolean
}
interface AuthState {
  user: Member | null
  loading: boolean
  error: string
  canPost: boolean
  canEdit: boolean
  canDelete: boolean
  refresh: () => Promise<void>
  logout: () => Promise<void>
  completeProfile: (input: { studentId: string; department: string; name: string }) => Promise<void>
}
const AuthContext = createContext<AuthState | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<Member | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const refresh = useCallback(async () => {
    try { setUser(await api<Member>('/api/auth/me')); setError('') }
    catch (e) {
      setUser(null)
      setError(e instanceof ApiError && e.status === 401 ? '' : '로그인 상태를 확인하지 못했습니다.')
    } finally { setLoading(false) }
  }, [])
  useEffect(() => {
    void refresh()
    const unauthorized = () => { setUser(null) }
    const onFocus = () => { void refresh() }
    window.addEventListener('hyai:unauthorized', unauthorized)
    window.addEventListener('focus', onFocus)
    return () => {
      window.removeEventListener('hyai:unauthorized', unauthorized)
      window.removeEventListener('focus', onFocus)
    }
  }, [refresh])
  const logout = async () => {
    try { await api('/api/auth/logout', { method: 'POST' }) }
    catch (e) { if (!(e instanceof ApiError && e.status === 401)) throw e }
    setUser(null)
  }
  const completeProfile = async (input: { studentId: string; department: string; name: string }) => {
    setUser(await api<Member>('/api/auth/profile', { method: 'POST', body: JSON.stringify(input) }))
  }
  return <AuthContext.Provider value={{ user, loading, error, refresh, logout, completeProfile,
    canPost: !!user?.profileComplete && ['임원진', '관리자'].includes(user.status),
    canEdit: !!user?.profileComplete && user.status === '관리자',
    canDelete: !!user?.profileComplete && user.status === '관리자',
  }}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('AuthProvider is missing')
  return context
}

export function ProfileGate({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth()
  const { pathname } = useLocation()
  if (!loading && user && !user.profileComplete && !pathname.startsWith('/auth/')) {
    return <Navigate to="/auth/onboarding" replace />
  }
  return <>{children}</>
}
