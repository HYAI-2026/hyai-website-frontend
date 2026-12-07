import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import { useAuth } from '../../auth/AuthContext'
import Seo from '../../components/common/Seo'
import { api, ApiError } from '../../lib/api'
import { readPage, withPage } from '../../lib/pagination'
import styles from './SecretPage.module.css'
import authStyles from '../../assets/styles/Auth.module.css'

interface SecretPost {
  id: string
  title: string
  body: string
  created_at: string
  revision: number
}
type Access = 'checking' | 'locked' | 'unlocked' | 'error'
const PAGE_SIZE = 10

export default function SecretPage() {
  const { canEdit, refresh } = useAuth()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const postId = params.get('id') ?? ''
  const page = readPage(params.get('page')) - 1
  const listPath = withPage('/secret', page + 1)
  const [access, setAccess] = useState<Access>('checking')
  const [posts, setPosts] = useState<SecretPost[]>([])
  const [detail, setDetail] = useState<SecretPost | null>(null)
  const [loadedPostId, setLoadedPostId] = useState('')
  const [hasMore, setHasMore] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const [fetching, setFetching] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const submitting = useRef(false)
  const [editing, setEditing] = useState<SecretPost | 'new' | null>(null)
  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' })
    setEditing(null); setTitle(''); setBody('')
  }, [postId, page])

  useEffect(() => {
    const onFocus = () => setAttempt(n => n + 1)
    window.addEventListener('focus', onFocus)
    return () => window.removeEventListener('focus', onFocus)
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    let active = true
    setFetching(true); setError(''); setDetail(null)
    setAccess(current => current === 'error' ? 'checking' : current)
    const load = async () => {
      try {
        const state = await api<{ status: 'locked' | 'unlocked' }>('/api/secret/access', { signal: controller.signal })
        if (!active) return
        if (state.status !== 'unlocked') {
          setAccess('locked'); setPosts([]); setEditing(null); setTitle(''); setBody('')
          return
        }
        if (postId) {
          const result = await api<SecretPost>(`/api/secret/posts/${encodeURIComponent(postId)}`, { signal: controller.signal })
          if (!active) return
          setDetail(result); setLoadedPostId(postId); setAccess('unlocked')
        } else {
          const result = await api<SecretPost[]>(`/api/secret/posts?offset=${page * PAGE_SIZE}&limit=${PAGE_SIZE + 1}`, { signal: controller.signal })
          if (!active) return
          setPosts(result.slice(0, PAGE_SIZE)); setHasMore(result.length > PAGE_SIZE); setAccess('unlocked')
          if (page > 0 && result.length === 0) navigate(withPage('/secret', page), { replace: true })
        }
      } catch (err) {
        if (!active) return
        setPosts([])
        if (postId && err instanceof ApiError && [404, 422].includes(err.status)) {
          setDetail(null); setLoadedPostId(postId); setAccess('unlocked')
        } else if (err instanceof ApiError && err.status === 403) {
          setAccess('locked'); setEditing(null); setTitle(''); setBody('')
        } else {
          setAccess('error'); setError(err instanceof Error ? err.message : '불러오지 못했습니다.')
        }
      } finally { if (active) setFetching(false) }
    }
    void load()
    return () => { active = false; controller.abort() }
  }, [page, postId, attempt, navigate])

  useEffect(() => {
    if (!canEdit) { setEditing(null); setTitle(''); setBody('') }
  }, [canEdit])

  const handleFailure = async (err: unknown) => {
    setError(err instanceof Error ? err.message : '요청을 처리하지 못했습니다.')
    if (err instanceof ApiError && [401, 403].includes(err.status)) {
      setEditing(null); setTitle(''); setBody(''); setPosts([]); setDetail(null)
      setAccess('checking')
      setAttempt(n => n + 1)
      await refresh()
    }
  }
  const beginEdit = (post: SecretPost | 'new') => {
    setEditing(post); setTitle(post === 'new' ? '' : post.title); setBody(post === 'new' ? '' : post.body); setError('')
  }
  const save = async (event: FormEvent) => {
    event.preventDefault()
    if (!canEdit || !editing || submitting.current) return
    if (!title.trim() || !body.trim()) { setError('제목과 본문을 입력해 주세요.'); return }
    submitting.current = true; setBusy(true); setError('')
    try {
      const saved = await api<SecretPost>(editing === 'new' ? '/api/secret/posts' : `/api/secret/posts/${editing.id}`, {
        method: editing === 'new' ? 'POST' : 'PUT',
        body: JSON.stringify({ title: title.trim(), body: body.trim(), ...(editing === 'new' ? {} : { revision: editing.revision }) }),
      })
      setEditing(null); setTitle(''); setBody(''); setAttempt(n => n + 1)
      navigate(withPage(`/secret?id=${encodeURIComponent(saved.id)}`, editing === 'new' ? 1 : page + 1), { replace: editing !== 'new' })
    } catch (err) { await handleFailure(err) }
    finally { submitting.current = false; setBusy(false) }
  }
  const remove = async (post: SecretPost) => {
    if (!canEdit || submitting.current || !window.confirm('이 글을 삭제하시겠습니까?')) return
    submitting.current = true; setBusy(true); setError('')
    try {
      await api(`/api/secret/posts/${post.id}?revision=${post.revision}`, { method: 'DELETE' })
      setDetail(null)
      navigate(listPath, { replace: true })
      setAttempt(n => n + 1)
    } catch (err) { await handleFailure(err) }
    finally { submitting.current = false; setBusy(false) }
  }
  const lock = async () => {
    if (submitting.current) return
    submitting.current = true; setBusy(true); setError('')
    try {
      await api('/api/secret/access', { method: 'DELETE' })
      setPosts([]); setDetail(null); setEditing(null); setTitle(''); setBody(''); setAccess('locked')
      navigate('/', { replace: true })
    } catch (err) { await handleFailure(err) }
    finally { submitting.current = false; setBusy(false) }
  }

  // Static HTML and the initial access check must not reveal the secret page UI or tab title.
  if (access !== 'unlocked') return <>
    <Seo title="HYAI" noSuffix description="HYAI 웹사이트" path="/secret" noindex />
    {access === 'locked' && <Navigate to="/" replace />}
    {access === 'error' && <section className={authStyles.card}>
      <p role="alert">페이지를 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.</p>
      <div className={authStyles.toolbar}>
        <button type="button" className={authStyles.primary} onClick={() => setAttempt(n => n + 1)}>다시 시도</button>
        <Link to="/">홈으로 돌아가기</Link>
      </div>
    </section>}
  </>

  return <section className={styles.page} data-secret-state={access}>
    <Seo title="Secret" description="비밀의 공간" path="/secret" noindex />
    <div className={styles.container}>
      <header className={styles.header}>
        <div><span className={styles.status}>unlocked</span><h1>Secret</h1></div>
        <button type="button" onClick={lock} disabled={busy}>문 잠그고 나가기</button>
      </header>
      {error && <p role="alert" className={styles.error}>{error}</p>}
        <p className={styles.welcome}>신비의 공간으로 환영합니다.</p>
        {postId && !busy && <Link className={styles.backLink} to={listPath}>← 목록으로</Link>}
        {!postId && <div className={styles.toolbar}><h2>비밀의 기록</h2>{canEdit && !editing && <button type="button" onClick={() => beginEdit('new')} disabled={busy}>글 작성</button>}</div>}
        {canEdit && editing && <form onSubmit={save} className={styles.panel}>
          <h2>{editing === 'new' ? '새 기록 작성' : '기록 수정'}</h2>
          <fieldset disabled={busy} className={styles.fields}>
            <label>제목<input required maxLength={200} value={title} onChange={e => setTitle(e.target.value)} /></label>
            <label>본문<textarea required maxLength={30000} rows={12} value={body} onChange={e => setBody(e.target.value)} /></label>
            <div className={styles.actions}><button type="submit">{busy ? '저장 중…' : '저장'}</button><button type="button" onClick={() => { setEditing(null); setTitle(''); setBody(''); setError('') }}>취소</button></div>
          </fieldset>
        </form>}
        {!editing && (fetching || (postId && loadedPostId !== postId) ? <p role="status">기록을 불러오는 중…</p> : postId ? (
          detail?.id === postId ? <article className={styles.panel}>
            <time dateTime={detail.created_at}>{new Date(detail.created_at).toLocaleDateString('ko-KR', { timeZone: 'Asia/Seoul' })}</time>
            <h2>{detail.title}</h2><p className={styles.body}>{detail.body}</p>
            {canEdit && <div className={styles.actions}><button type="button" onClick={() => beginEdit(detail)} disabled={busy}>수정</button><button type="button" onClick={() => void remove(detail)} disabled={busy}>삭제</button></div>}
          </article> : <p className={styles.panel}>글이 없거나 삭제되었습니다.</p>
        ) : <>
          {posts.length === 0 && <p className={styles.panel}>아직 남겨진 기록이 없습니다.</p>}
          {posts.map(post => <Link className={`${styles.panel} ${styles.postLink}`} key={post.id}
            to={withPage(`/secret?id=${encodeURIComponent(post.id)}`, page + 1)}>
            <time dateTime={post.created_at}>{new Date(post.created_at).toLocaleDateString('ko-KR', { timeZone: 'Asia/Seoul' })}</time>
            <h2>{post.title}<span className={styles.postArrow} aria-hidden="true">→</span></h2>
          </Link>)}
          {(page > 0 || hasMore) && <nav aria-label="비밀의 기록 페이지" className={styles.actions}>
            <button type="button" disabled={page === 0 || busy} onClick={() => navigate(withPage('/secret', page))}>이전</button><span>{page + 1}페이지</span><button type="button" disabled={!hasMore || busy} onClick={() => navigate(withPage('/secret', page + 2))}>다음</button>
          </nav>}
        </>)}
    </div>
  </section>
}
