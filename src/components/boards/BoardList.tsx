import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../../auth/AuthContext'
import { boards, fetchBoardPosts, postPath, thumbnail, type BoardPost, type Category } from '../../data/boards'
import PostCard from '../common/PostCard'
import Seo from '../common/Seo'
import styles from '../../assets/styles/StudyContent.module.css'
import authStyles from '../../assets/styles/Auth.module.css'

export default function BoardList({ category }: { category: Category }) {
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
  return <section className={styles.panel}>
    <Seo title={board.title} description={`HYAI ${board.title} 게시판입니다.`} path={board.path} />
    <h2 className={styles.heading}>{board.title}</h2>
    {canPost && <div className={authStyles.toolbar}><Link className={authStyles.primary} to={`${board.base}/new`}>글 작성</Link></div>}
    {loading ? <p role="status">게시글을 불러오는 중…</p> : error ? <div role="alert"><p>{error}</p><button onClick={() => setAttempt(n => n + 1)}>다시 시도</button></div>
      : posts.length === 0 ? <p>등록된 게시글이 없습니다.</p>
      : category === 'awards' ? <ul className={styles.awardsList}>{posts.map(post => <li key={post.id} className={styles.awardsItem}><Link to={postPath(post)}>{post.title}</Link></li>)}</ul>
      : <div className={styles.lectureGrid}>{posts.map((post, index) => <PostCard key={post.id} post={{ id: index, title: post.title, summary: post.summary, date: post.date, image: thumbnail(post), href: postPath(post) }} />)}</div>}
  </section>
}
