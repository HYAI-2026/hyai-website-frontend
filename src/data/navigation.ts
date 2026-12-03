import type { NavItem, QuickMenuItem } from '../types'

export const mainNav: NavItem[] = [
  {
    label: '학회소개',
    href: '/introduction',
    children: [
      { label: '소개', href: '/introduction' },
      { label: '연혁 및 현황', href: '/introduction/history' },
      { label: '활동소개', href: '/introduction/activities' },
      { label: '학회캐릭터', href: '/introduction/character' },
    ],
  },
  {
    label: '구성원',
    href: '/members',
    children: [
      { label: '1기 임원진', href: '/members/1' },
      { label: '2기 임원진', href: '/members/2' },
      { label: '3기 임원진', href: '/members/3' },
      { label: '4기 임원진', href: '/members/4' },
      { label: '5-1기 임원진', href: '/members' },
      { label: '5-2기 임원진', href: '/members/5-2' },
    ],
  },
  {
    label: '학술활동',
    href: '/study',
    children: [
      { label: 'HYAI N주특강', href: '/study' },
      { label: '자율그룹스터디', href: '/study/group' },
      { label: '일일세미나', href: '/study/seminar' },
      { label: '야식사업세미나', href: '/study/night-seminar' },
      { label: 'HYAI 대회', href: '/study/competition' },
    ],
  },
  {
    label: '초청강연',
    href: '/lectures',
    children: [
      { label: '교수님 초청강연', href: '/lectures' },
      { label: '외부인 초청강연', href: '/lectures/external' },
    ],
  },
  {
    label: '교류활동',
    href: '/exchange',
    children: [
      { label: 'HY-GO!', href: '/exchange' },
      { label: '모각코', href: '/exchange/mogakco' },
      { label: 'MT', href: '/exchange/mt' },
    ],
  },
  {
    label: '학회원 활동',
    href: '/activities',
    children: [
      { label: '학회 소식', href: '/activities' },
      { label: '수상경력', href: '/activities/awards' },
      { label: '갤러리', href: '/activities/gallery' },
    ],
  },
]

export const topNav: NavItem[] = [
  { label: 'HYAI', href: '/' },
  { label: '소프트웨어융합대학', href: 'http://computing.hanyang.ac.kr/' },
  { label: 'SW중심대학사업단', href: 'https://computer.hanyang.ac.kr/' },
  { label: '인공지능학과', href: 'http://aix.hanyang.ac.kr/' },
  { label: 'HY-GO', href: 'https://hygo.hyai.kr' },
]

export const quickMenu: QuickMenuItem[] = [
  { label: '학회소개', href: '/introduction', icon: '🎓' },
  { label: '활동소개', href: '/introduction/activities', icon: '📋' },
  { label: '학술활동', href: '/study', icon: '📚' },
  { label: '교류활동', href: '/exchange', icon: '🤝' },
  { label: '수상경력', href: '/activities/awards', icon: '🏆' },
]
