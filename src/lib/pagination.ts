export const PAGE_SIZE = 6
export function readPage(value: string | null): number {
  if (!value || !/^[1-9]\d*$/.test(value)) return 1
  const parsed = Number(value)
  return Number.isSafeInteger(parsed) ? parsed : 1
}
export function withPage(path: string, page: number): string {
  const [pathname, query = ''] = path.split('?')
  const params = new URLSearchParams(query)
  if (page > 1) params.set('page', String(page)); else params.delete('page')
  const search = params.toString()
  return `${pathname}${search ? `?${search}` : ''}`
}
