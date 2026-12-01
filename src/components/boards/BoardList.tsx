import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../../auth/AuthContext'
import { boards, fetchBoardPosts, postPath, thumbnail, type BoardPost, type Category } from '../../data/boards'
import { mogakcoSemester, mogakcoSemesters, mogakcoSemesterPath, type MogakcoSemester } from '../../data/mogakcoSemesters'
import PostCard from '../common/PostCard'
import Seo from '../common/Seo'
import styles from '../../assets/styles/StudyContent.module.css'
import authStyles from '../../assets/styles/Auth.module.css'

export default function BoardList({ category, semester }: { category: Category; semester?: MogakcoSemester }) {
  const [posts, setPosts] = useState<BoardPost[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)
  const { canPost } = useAuth()
  const board = boards[category]
  useEffect(() => {
    let cancelled = false
    setLoading(true); setError(''); setPosts([])
    fetchBoardPosts(category).then(data => { if (!cancelled) setPosts(data) })
      .catch(e => { if (!cancelled) setError(e.message) })
      .finally(() => { if (!cancelled) setLoading(false) })
    return () => { cancelled = true }
  }, [category, attempt])
  const visiblePosts = category === 'mogakco' && semester ? posts.filter(post => mogakcoSemester(post) === semester) : posts
  const title = semester ? `${board.title} · ${mogakcoSemesters[semester]}` : board.title
  return <section className={styles.panel}>
    <Seo title={title} description={`HYAI ${board.title} 게시판입니다.`} path={semester ? mogakcoSemesterPath(semester) : board.path} />
    {semester && <Link to={board.path}>← 학기 선택</Link>}
    <h2 className={styles.heading}>{title}</h2>
    {canPost && <div className={authStyles.toolbar}><Link className={authStyles.primary} to={`${board.base}/new`}>글 작성</Link></div>}
    {loading ? <p role="status">게시글을 불러오는 중…</p> : error ? <div role="alert"><p>{error}</p><button onClick={() => setAttempt(n => n + 1)}>다시 시도</button></div>
      : visiblePosts.length === 0 ? <p>등록된 게시글이 없습니다.</p>
      : category === 'awards' ? <ul className={styles.awardsList}>{visiblePosts.map(post => <li key={post.id} className={styles.awardsItem}><Link to={postPath(post)}>{post.title}</Link></li>)}</ul>
      : <div className={styles.lectureGrid}>{visiblePosts.map((post, index) => <PostCard key={post.id} post={{ id: index, title: post.title, summary: post.summary, date: post.date, image: thumbnail(post), href: postPath(post) }} />)}</div>}
  </section>
}
