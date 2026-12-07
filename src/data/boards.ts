import { supabase } from '../lib/supabase'
import { imageThumbnail } from '../lib/media'
import { newestPostsFirst } from '../lib/postOrder'

export const boards = {
  news: { title: '학회 소식', path: '/activities', base: '/activities/news' },
  nweek: { title: 'HYAI N주특강', path: '/study', base: '/study/lecture' },
  group: { title: '자율그룹스터디', path: '/study/group', base: '/study/group' },
  seminar: { title: '일일세미나', path: '/study/seminar', base: '/study/seminar' },
  competition: { title: 'HYAI 대회', path: '/study/competition', base: '/study/competition' },
  'night-seminar': { title: '야식사업세미나', path: '/study/night-seminar', base: '/study/night-seminar' },
  professor: { title: '교수님 초청강연', path: '/lectures', base: '/lectures/professor' },
  external: { title: '외부인 초청강연', path: '/lectures/external', base: '/lectures/external' },
  haigo: { title: 'HY-GO!', path: '/exchange', base: '/exchange/haigo' },
  mogakco: { title: '모각코', path: '/exchange/mogakco', base: '/exchange/mogakco' },
  mt: { title: 'MT', path: '/exchange/mt', base: '/exchange/mt' },
  awards: { title: '수상경력', path: '/activities/awards', base: '/activities/awards' },
  gallery: { title: '갤러리', path: '/activities/gallery', base: '/activities/gallery' },
} as const
export type Category = keyof typeof boards
export interface BoardPost {
  id: string; category: Category; title: string; summary: string; date: string
  images: string[]; paragraphs: string[]; cover_image: string
  created_at?: string
}
const fields = 'id,category,title,summary,date,images,paragraphs,cover_image,created_at'
export const thumbnail = (post: BoardPost) => imageThumbnail(post.images, post.cover_image)
export const postPath = (post: Pick<BoardPost, 'id' | 'category'>) => `${boards[post.category].base}/view?id=${encodeURIComponent(post.id)}`
export async function fetchBoardPosts(category: Category): Promise<BoardPost[]> {
  const result: BoardPost[] = []
  for (let offset = 0; ; offset += 100) {
    const { data, error } = await supabase.from('hyai_posts').select(fields).eq('category', category)
      .order('created_at', { ascending: false }).order('id', { ascending: false }).range(offset, offset + 99)
    if (error) throw new Error('게시글을 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.')
    result.push(...(data as BoardPost[]))
    if (data.length < 100) return newestPostsFirst(result)
  }
}
export async function fetchBoardPost(category: Category, id: string): Promise<BoardPost | null> {
  const { data, error } = await supabase.from('hyai_posts').select(fields).eq('id', id).eq('category', category).maybeSingle()
  if (error) throw new Error('게시글을 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.')
  return data as BoardPost | null
}
