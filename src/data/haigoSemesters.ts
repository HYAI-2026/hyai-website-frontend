import type { BoardPost } from './boards'

export const haigoSemesters = {
  '2026-1': '1학기',
  '2026-2': '2학기',
} as const
export type HaigoSemester = keyof typeof haigoSemesters
export function isHaigoSemester(value: string | null): value is HaigoSemester {
  return value === '2026-1' || value === '2026-2'
}

export function haigoSemester(post: Pick<BoardPost, 'id'>): HaigoSemester {
  // Keep the original first-semester groups together even if their titles are edited.
  // New posts (including second-semester groups with repeated numbers) belong to semester 2.
  return /^haigo--group-(?:[1-9]|10|11)$/.test(post.id) ? '2026-1' : '2026-2'
}

export const haigoSemesterPath = (semester: HaigoSemester) => `/exchange?semester=${semester}`
