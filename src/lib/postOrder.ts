interface DatedPost {
  date: string
  created_at?: string
}

// Compare activity dates numerically, including YY.MM.DD and YYYY-MM-DD.
// A period such as "26.03 ~ 26.05" uses its start date; month-only dates use day 1.
export function activityDateKey(value: string): number | undefined {
  const match = value.trim().match(/^(\d{4}|\d{2})\s*[.\-/년]\s*(\d{1,2})(?:\s*[.\-/월]\s*(\d{1,2}))?(?=$|[\s.~～–—월일T])/)
  if (!match) return undefined
  const year = match[1].length === 2 ? 2000 + Number(match[1]) : Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3] ?? 1)
  const parsed = new Date(Date.UTC(year, month - 1, day))
  if (parsed.getUTCFullYear() !== year || parsed.getUTCMonth() !== month - 1 || parsed.getUTCDate() !== day) return undefined
  return year * 10000 + month * 100 + day
}

export function newestPostsFirst<T extends DatedPost>(posts: readonly T[]): T[] {
  return posts.map(post => ({
    post,
    date: activityDateKey(post.date) ?? activityDateKey(post.created_at ?? '') ?? 0,
    created: Date.parse(post.created_at ?? '') || 0,
  })).sort((a, b) => b.date - a.date || b.created - a.created).map(item => item.post)
}
