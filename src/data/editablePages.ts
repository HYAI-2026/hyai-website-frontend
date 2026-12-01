import characterImage from '../assets/images/character.jpeg'
import profileImage from '../assets/images/profile.png'
import { supabase } from '../lib/supabase'
import { overviewContent, historyItems, activityItems, characterContent } from './introduction'
import { getExecutiveCohort, type ExecutiveCohort } from './members'

export type PageId = 'intro-overview' | 'intro-history' | 'intro-activities' | 'intro-character' | `members-${ExecutiveCohort}`
export interface OverviewContent { kind: 'overview'; title: string; paragraphs: string[]; stats: { label: string; value: string; note: string }[] }
export interface HistoryContent { kind: 'history'; title: string; items: { date: string; title: string }[] }
export interface ActivitiesContent { kind: 'activities'; title: string; items: { name: string; description: string }[] }
export interface CharacterContent { kind: 'character'; title: string; name: string; designer: string; date: string; description: string; image: string }
export interface Executive { id: string; name: string; role: string; grade: string; department: string; image: string }
export interface MembersContent { kind: 'members'; title: string; members: Executive[] }
export type PageContent = OverviewContent | HistoryContent | ActivitiesContent | CharacterContent | MembersContent
export interface PageRecord<T extends PageContent = PageContent> { id: PageId; revision: number; content: T }

export const overviewDefault: OverviewContent = { kind: 'overview', title: '소개', ...overviewContent }
export const historyDefault: HistoryContent = { kind: 'history', title: '연혁 및 현황', items: historyItems }
export const activitiesDefault: ActivitiesContent = { kind: 'activities', title: '활동 소개', items: activityItems }
export const characterDefault: CharacterContent = { kind: 'character', title: '학회캐릭터', ...characterContent, image: 'builtin:character' }
export function membersDefault(cohort: ExecutiveCohort): MembersContent {
  const data = getExecutiveCohort(cohort)
  return { kind: 'members', title: data.title, members: data.executives.map(person => ({ ...person, grade: person.grade ?? '', department: person.department ?? '', image: 'builtin:profile' })) }
}
export function pageImage(ref: string): string {
  if (ref === 'builtin:character') return characterImage
  if (ref === 'builtin:profile') return profileImage
  return ref
}
export async function fetchPage<T extends PageContent>(id: PageId, kind: T['kind']): Promise<PageRecord<T>> {
  const { data, error } = await supabase.from('hyai_pages').select('id,content,revision').eq('id', id).single()
  if (error || !data || data.content?.kind !== kind || !Number.isInteger(data.revision)) {
    throw new Error('최신 내용을 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.')
  }
  return data as PageRecord<T>
}
