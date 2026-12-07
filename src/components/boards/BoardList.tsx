import { useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useAuth } from '../../auth/AuthContext'
import { boards, fetchBoardPosts, postPath, thumbnail, type BoardPost, type Category } from '../../data/boards'
import { mogakcoSemester, mogakcoSemesters, mogakcoSemesterPath, type MogakcoSemester } from '../../data/mogakcoSemesters'
import { haigoSemester, haigoSemesters, haigoSemesterPath, type HaigoSemester } from '../../data/haigoSemesters'
import Pagination from '../common/Pagination'
import { PAGE_SIZE, readPage, withPage } from '../../lib/pagination'
import { isPdfUrl } from '../../lib/media'
import PostCard from '../common/PostCard'
import Seo from '../common/Seo'
import styles from '../../assets/styles/StudyContent.module.css'
import authStyles from '../../assets/styles/Auth.module.css'

export default function BoardList({ category, semester }: { category: Category; semester?: MogakcoSemester | HaigoSemester }) {
  const [posts, setPosts] = useState<BoardPost[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)
  const { canPost } = useAuth()
  const board = boards[category]
  const [params, setParams] = useSearchParams()
  const panel = useRef<HTMLElement>(null)
  useEffect(() => {
    let cancelled = false
    setLoading(true); setError(''); setPosts([])
    fetchBoardPosts(category).then(data => { if (!cancelled) setPosts(data) })
      .catch(e => { if (!cancelled) setError(e.message) })
      .finally(() => { if (!cancelled) setLoading(false) })
    return () => { cancelled = true }
  }, [category, attempt])
  const visiblePosts = semester && (category === 'mogakco' || category === 'haigo')
    ? posts.filter(post => (category === 'haigo' ? haigoSemester(post) : mogakcoSemester(post)) === semester) : posts
  const pageCount = Math.ceil(visiblePosts.length / PAGE_SIZE)
  const page = Math.min(readPage(params.get('page')), Math.max(1, pageCount))
  const pagePosts = visiblePosts.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)
  useEffect(() => {
    if (loading || error) return
    const value = params.get('page')
    if (value !== null && value !== (page > 1 ? String(page) : null)) {
      const next = new URLSearchParams(params)
      if (page > 1) next.set('page', String(page)); else next.delete('page')
      setParams(next, { replace: true })
    }
  }, [loading, error, page, params, setParams])
  const changePage = (nextPage: number) => {
    const next = new URLSearchParams(params)
    if (nextPage > 1) next.set('page', String(nextPage)); else next.delete('page')
    setParams(next)
    if (panel.current) window.scrollTo({ top: Math.max(0, panel.current.getBoundingClientRect().top + window.scrollY - 180), behavior: 'smooth' })
  }
  const listPath = semester ? (category === 'haigo' ? haigoSemesterPath(semester) : mogakcoSemesterPath(semester)) : board.path
  const title = semester ? `${board.title} · ${(category === 'haigo' ? haigoSemesters : mogakcoSemesters)[semester]}` : board.title
  return <section ref={panel} className={styles.panel}>
    <Seo title={title} description={`HYAI ${board.title} 게시판입니다.`} path={listPath} />
    {semester && category === 'mogakco' && <Link to={board.path}>← 학기 선택</Link>}
    <h2 className={styles.heading}>{title}</h2>
    {category === 'haigo' && <nav className={authStyles.toolbar} aria-label="HY-GO 학기 선택">
      {(Object.keys(haigoSemesters) as HaigoSemester[]).map(key => <Link key={key}
        className={semester === key ? authStyles.primary : authStyles.secondary}
        aria-current={semester === key ? 'page' : undefined} to={haigoSemesterPath(key)}>{haigoSemesters[key]}</Link>)}
    </nav>}
    {canPost && <div className={authStyles.toolbar}><Link className={authStyles.primary} to={`${board.base}/new${category === 'haigo' && semester ? `?semester=${semester}` : ''}`}>글 작성</Link></div>}
    {loading ? <p role="status">게시글을 불러오는 중…</p> : error ? <div role="alert"><p>{error}</p><button onClick={() => setAttempt(n => n + 1)}>다시 시도</button></div>
      : visiblePosts.length === 0 ? <p>등록된 게시글이 없습니다.</p>
      : category === 'awards' ? <ul className={styles.awardsList}>{pagePosts.map(post => <li key={post.id} className={styles.awardsItem}><Link to={withPage(postPath(post), page)}>{post.title}</Link></li>)}</ul>
      : <div className={styles.lectureGrid}>{pagePosts.map((post, index) => <PostCard key={post.id} post={{ id: index, title: post.title, summary: post.summary, date: post.date, image: thumbnail(post), pdfUrl: post.images.find(isPdfUrl), href: withPage(postPath(post), page) }} />)}</div>}
    {!loading && !error && <Pagination page={page} pageCount={pageCount} onChange={changePage} href={number => withPage(listPath, number)} />}
  </section>
}
