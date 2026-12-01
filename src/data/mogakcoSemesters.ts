import type { BoardPost } from './boards'

export const mogakcoSemesters = {
  '2026-1': '26년도 1학기',
  '2026-2': '26년도 2학기',
} as const
export type MogakcoSemester = keyof typeof mogakcoSemesters
export function isMogakcoSemester(value: string | null): value is MogakcoSemester {
  return value === '2026-1' || value === '2026-2'
}
export function mogakcoSemester(post: Pick<BoardPost, 'date'>): MogakcoSemester | undefined {
  const match = post.date.trim().match(/^(?:2026|26)[.\-/]\s*(\d{1,2})(?=[.\-/\s]|$)/)
  if (!match) return undefined
  const month = Number(match[1])
  if (month < 1 || month > 12) return undefined
  return month <= 6 ? '2026-1' : '2026-2'
}
export const mogakcoSemesterPath = (semester: MogakcoSemester) => `/exchange/mogakco?semester=${semester}`
