import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { api } from '../lib/api'

export interface MemberCohort { id: `members-${string}`; cohort: string; revision: number }
export const cohortLabel = (cohort: string) => `${cohort}기 임원진`
export function cohortPath(cohort: string) {
  if (cohort === '5-1') return '/members'
  if (['1', '2', '3', '4', '5-2'].includes(cohort)) return `/members/${cohort}`
  return `/members/view?cohort=${encodeURIComponent(cohort)}`
}
const sorted = (items: MemberCohort[]) => [...items].sort((a, b) => a.cohort.localeCompare(b.cohort, 'en', { numeric: true }))
export const defaultCohort = (items: MemberCohort[]) => items.find(item => item.cohort === '5-1')?.cohort ?? items[items.length - 1]?.cohort

interface CohortState {
  cohorts: MemberCohort[]; loading: boolean; error: string
  refresh: () => Promise<void>
  remember: (item: MemberCohort) => void
  forget: (cohort: string) => void
}
const CohortContext = createContext<CohortState | null>(null)

export function MemberCohortProvider({ children }: { children: ReactNode }) {
  const [cohorts, setCohorts] = useState<MemberCohort[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const generation = useRef(0)
  const refresh = useCallback(async () => {
    const request = ++generation.current
    setLoading(true); setError('')
    try {
      const items = await api<MemberCohort[]>('/api/member-cohorts')
      if (generation.current === request) setCohorts(sorted(items))
    } catch (e) {
      if (generation.current === request) setError(e instanceof Error ? e.message : '기수 목록을 불러오지 못했습니다.')
    } finally {
      if (generation.current === request) setLoading(false)
    }
  }, [])
  useEffect(() => { void refresh(); return () => { generation.current++ } }, [refresh])
  const remember = (item: MemberCohort) => {
    generation.current++; setLoading(false); setError('')
    setCohorts(items => sorted([...items.filter(existing => existing.cohort !== item.cohort), item]))
  }
  const forget = (cohort: string) => {
    generation.current++; setLoading(false); setError('')
    setCohorts(items => items.filter(item => item.cohort !== cohort))
  }
  return <CohortContext.Provider value={{ cohorts, loading, error, refresh, remember, forget }}>{children}</CohortContext.Provider>
}

export function useMemberCohorts() {
  const context = useContext(CohortContext)
  if (!context) throw new Error('MemberCohortProvider is missing')
  return context
}
