import type { PostCard } from '../types'
import { supabase } from '../lib/supabase'
import { imageThumbnail } from '../lib/media'
import { fetchBoardPosts } from './boards'

export interface NewsPost {
  id: string
  title: string
  date: string
  thumbnail: string
  images: string[]
  paragraphs: string[]
}

// 기존 정적 주소만 보존합니다. 본문/이미지는 hyai_posts를 단일 원본으로 사용합니다.
export const newsPosts = ['baram', 'hygo-ranking', 'nweek-end', 'swcontest-2026', 'modudak-intern']
  .map(id => ({ id }))

type NewsRow = Omit<NewsPost, 'thumbnail'>

export async function fetchNewsPosts(): Promise<NewsPost[]> {
  const rows = await fetchBoardPosts('news')
  return rows.map(row => ({ ...row, thumbnail: imageThumbnail(row.images) }))
}

export async function fetchNewsPost(
  id: string | undefined,
): Promise<NewsPost | undefined> {
  if (!id) return undefined
  const { data, error } = await supabase.from('hyai_posts')
    .select('id,title,date,images,paragraphs').eq('category', 'news').eq('id', id).maybeSingle()
  if (error) throw error
  if (!data) return undefined
  const row = data as NewsRow
  return { ...row, thumbnail: imageThumbnail(row.images) }
}

export function getNewsDetailPath(id: string) {
  return newsPosts.some(post => post.id === id)
    ? `/activities/news/${id}`
    : `/activities/news/view?id=${encodeURIComponent(id)}`
}

export async function fetchHomeNewsPosts(): Promise<PostCard[]> {
  const posts = await fetchNewsPosts()
  return posts.map((post, index) => ({
    id: index + 1,
    title: post.title,
    date: post.date,
    image: post.thumbnail,
    href: getNewsDetailPath(post.id),
  }))
}
