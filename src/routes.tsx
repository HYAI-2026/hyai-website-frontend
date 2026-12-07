import MemberManagement from './components/members/MemberManagement'
import BoardWrite from './components/boards/BoardWrite'
import BoardList from './components/boards/BoardList'
import BoardDetail from './components/boards/BoardDetail'
import type { RouteRecord } from 'vite-react-ssg'

import RootLayout from './RootLayout'
import Home from './pages/Home'
import SecretPage from './pages/secret/SecretPage'
import NotFound from './pages/NotFound'
import { LoginPage, CallbackPage, OnboardingPage, AccountPage } from './pages/auth/AuthPages'
import NewsWritePage from './pages/activities/NewsWritePage'

import IntroductionLayout from './pages/introduction/IntroductionLayout'
import OverviewPage from './pages/introduction/OverviewPage'
import HistoryPage from './pages/introduction/HistoryPage'
import ActivitiesPage from './pages/introduction/ActivitiesPage'
import CharacterPage from './pages/introduction/CharacterPage'

import MembersLayout from './pages/members/MembersLayout'
import ExecutivesPage from './pages/members/ExecutivesPage'

import StudyLayout from './pages/study/StudyLayout'
import LecturePage from './pages/study/LecturePage'
import LectureDetailPage from './pages/study/LectureDetailPage'
import GroupStudyPage from './pages/study/GroupStudyPage'
import SeminarPage from './pages/study/SeminarPage'
import NightSeminarPage from './pages/study/NightSeminarPage'
import StudyCardDetailPage from './pages/study/StudyCardDetailPage'

import LecturesLayout from './pages/lectures/LecturesLayout'
import ProfessorLecturesPage from './pages/lectures/ProfessorLecturesPage'
import ExternalLecturesPage from './pages/lectures/ExternalLecturesPage'
import InvitedLectureDetailPage from './pages/lectures/InvitedLectureDetailPage'

import ExchangeLayout from './pages/exchange/ExchangeLayout'
import HaigoPage from './pages/exchange/HaigoPage'
import HaigoDetailPage from './pages/exchange/HaigoDetailPage'
import MogakcoPage from './pages/exchange/MogakcoPage'
import MogakcoDetailPage from './pages/exchange/MogakcoDetailPage'
import MtPage from './pages/exchange/MtPage'
import ExchangeCardDetailPage from './pages/exchange/ExchangeCardDetailPage'

import ActivitiesLayout from './pages/activities/ActivitiesLayout'
import NewsPage from './pages/activities/NewsPage'
import NewsDetailPage from './pages/activities/NewsDetailPage'
import AwardsPage from './pages/activities/AwardsPage'
import GalleryPage from './pages/activities/GalleryPage'
import GalleryDetailPage from './pages/activities/GalleryDetailPage'

// 동적 라우트의 사전 렌더 경로는 실제 데이터 배열에서 생성합니다(하드코딩 금지).
import { lectures, groupStudies, dailySeminars, nightSeminars } from './data/study'
import { professorLectures, externalLectures } from './data/invitedLectures'
import { haigoGroups } from './data/haigo'
import { visibleMogakcoSessions } from './data/mogakco'
import { mtEvents } from './data/exchange'
import { newsPosts } from './data/news'
import { galleryItems } from './data/gallery'

export const routes: RouteRecord[] = [
  {
    path: '/',
    element: <RootLayout />,
    children: [
      { index: true, element: <Home /> },
      { path: 'secret', element: <SecretPage /> },
      { path: 'auth/login', element: <LoginPage /> },
      { path: 'auth/callback', element: <CallbackPage /> },
      { path: 'auth/onboarding', element: <OnboardingPage /> },
      { path: 'auth/account', element: <AccountPage /> },
      { path: 'auth/members', element: <MemberManagement /> },

      {
        path: 'introduction',
        element: <IntroductionLayout />,
        children: [
          { index: true, element: <OverviewPage /> },
          { path: 'history', element: <HistoryPage /> },
          { path: 'activities', element: <ActivitiesPage /> },
          { path: 'character', element: <CharacterPage /> },
        ],
      },

      {
        path: 'members',
        element: <MembersLayout />,
        children: [
          { index: true, element: <ExecutivesPage /> },
          { path: 'view', element: <ExecutivesPage /> },
          { path: '1', element: <ExecutivesPage cohort="1" /> },
          { path: '2', element: <ExecutivesPage cohort="2" /> },
          { path: '3', element: <ExecutivesPage cohort="3" /> },
          { path: '4', element: <ExecutivesPage cohort="4" /> },
          { path: '5-2', element: <ExecutivesPage cohort="5-2" /> },
        ],
      },

      {
        path: 'study',
        element: <StudyLayout />,
        children: [
          { path: 'competition', element: <BoardList category="competition" /> },
          { path: 'competition/new', element: <BoardWrite category="competition" /> },
          { path: 'competition/edit', element: <BoardWrite category="competition" editing /> },
          { path: 'competition/view', element: <BoardDetail category="competition" /> },
          { path: 'lecture/new', element: <BoardWrite category="nweek" /> },
          { path: 'lecture/edit', element: <BoardWrite category="nweek" editing /> },
          { path: 'lecture/view', element: <BoardDetail category="nweek" /> },
          { path: 'group/new', element: <BoardWrite category="group" /> },
          { path: 'group/edit', element: <BoardWrite category="group" editing /> },
          { path: 'group/view', element: <BoardDetail category="group" /> },
          { path: 'seminar/new', element: <BoardWrite category="seminar" /> },
          { path: 'seminar/edit', element: <BoardWrite category="seminar" editing /> },
          { path: 'seminar/view', element: <BoardDetail category="seminar" /> },
          { path: 'night-seminar/new', element: <BoardWrite category="night-seminar" /> },
          { path: 'night-seminar/edit', element: <BoardWrite category="night-seminar" editing /> },
          { path: 'night-seminar/view', element: <BoardDetail category="night-seminar" /> },
          { index: true, element: <LecturePage /> },
          {
            path: 'lecture/:lectureId',
            element: <LectureDetailPage />,
            getStaticPaths: () => lectures.map((l) => `/study/lecture/${l.id}`),
          },
          { path: 'group', element: <GroupStudyPage /> },
          {
            path: 'group/:itemId',
            element: <StudyCardDetailPage category="group" />,
            getStaticPaths: () => groupStudies.map((i) => `/study/group/${i.id}`),
          },
          { path: 'seminar', element: <SeminarPage /> },
          {
            path: 'seminar/:itemId',
            element: <StudyCardDetailPage category="seminar" />,
            getStaticPaths: () => dailySeminars.map((i) => `/study/seminar/${i.id}`),
          },
          { path: 'night-seminar', element: <NightSeminarPage /> },
          {
            path: 'night-seminar/:itemId',
            element: <StudyCardDetailPage category="night-seminar" />,
            getStaticPaths: () => nightSeminars.map((i) => `/study/night-seminar/${i.id}`),
          },
        ],
      },

      {
        path: 'lectures',
        element: <LecturesLayout />,
        children: [
          { path: 'professor/new', element: <BoardWrite category="professor" /> },
          { path: 'professor/edit', element: <BoardWrite category="professor" editing /> },
          { path: 'professor/view', element: <BoardDetail category="professor" /> },
          { path: 'external/new', element: <BoardWrite category="external" /> },
          { path: 'external/edit', element: <BoardWrite category="external" editing /> },
          { path: 'external/view', element: <BoardDetail category="external" /> },
          { index: true, element: <ProfessorLecturesPage /> },
          {
            path: 'professor/:itemId',
            element: <InvitedLectureDetailPage category="professor" />,
            getStaticPaths: () => professorLectures.map((i) => `/lectures/professor/${i.id}`),
          },
          { path: 'external', element: <ExternalLecturesPage /> },
          {
            path: 'external/:itemId',
            element: <InvitedLectureDetailPage category="external" />,
            getStaticPaths: () => externalLectures.map((i) => `/lectures/external/${i.id}`),
          },
        ],
      },

      {
        path: 'exchange',
        element: <ExchangeLayout />,
        children: [
          { path: 'haigo/new', element: <BoardWrite category="haigo" /> },
          { path: 'haigo/edit', element: <BoardWrite category="haigo" editing /> },
          { path: 'haigo/view', element: <BoardDetail category="haigo" /> },
          { path: 'mogakco/new', element: <BoardWrite category="mogakco" /> },
          { path: 'mogakco/edit', element: <BoardWrite category="mogakco" editing /> },
          { path: 'mogakco/view', element: <BoardDetail category="mogakco" /> },
          { path: 'mt/new', element: <BoardWrite category="mt" /> },
          { path: 'mt/edit', element: <BoardWrite category="mt" editing /> },
          { path: 'mt/view', element: <BoardDetail category="mt" /> },
          { index: true, element: <HaigoPage /> },
          {
            path: 'haigo/:itemId',
            element: <HaigoDetailPage />,
            getStaticPaths: () => haigoGroups.map((g) => `/exchange/haigo/${g.id}`),
          },
          { path: 'mogakco', element: <MogakcoPage /> },
          {
            path: 'mogakco/:itemId',
            element: <MogakcoDetailPage />,
            getStaticPaths: () =>
              visibleMogakcoSessions.map((s) => `/exchange/mogakco/${s.id}`),
          },
          { path: 'mt', element: <MtPage /> },
          {
            path: 'mt/:itemId',
            element: <ExchangeCardDetailPage category="mt" />,
            getStaticPaths: () => mtEvents.map((e) => `/exchange/mt/${e.id}`),
          },
        ],
      },

      {
        path: 'activities',
        element: <ActivitiesLayout />,
        children: [
          { path: 'awards/new', element: <BoardWrite category="awards" /> },
          { path: 'awards/edit', element: <BoardWrite category="awards" editing /> },
          { path: 'awards/view', element: <BoardDetail category="awards" /> },
          { path: 'gallery/new', element: <BoardWrite category="gallery" /> },
          { path: 'gallery/edit', element: <BoardWrite category="gallery" editing /> },
          { path: 'gallery/view', element: <BoardDetail category="gallery" /> },
          { index: true, element: <NewsPage /> },
          { path: 'news/new', element: <NewsWritePage /> },
          { path: 'news/edit', element: <BoardWrite category="news" editing /> },
          // Static path + query ID keeps newly created posts refreshable on GitHub Pages.
          { path: 'news/view', element: <NewsDetailPage /> },
          {
            path: 'news/:itemId',
            element: <NewsDetailPage />,
            getStaticPaths: () => newsPosts.map((p) => `/activities/news/${p.id}`),
          },
          { path: 'awards', element: <AwardsPage /> },
          { path: 'gallery', element: <GalleryPage /> },
          {
            path: 'gallery/:itemId',
            element: <GalleryDetailPage />,
            getStaticPaths: () => galleryItems.map((i) => `/activities/gallery/${i.id}`),
          },
        ],
      },

      // 사전 렌더되는 404 페이지 (빌드 후 dist/404.html 로 복사됨)
      { path: '404', element: <NotFound /> },
      // 클라이언트에서 알 수 없는 경로 진입 시 폴백
      { path: '*', element: <NotFound /> },
    ],
  },
]
