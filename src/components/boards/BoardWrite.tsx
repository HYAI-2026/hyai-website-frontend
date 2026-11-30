import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { useAuth } from '../../auth/AuthContext'
import { api } from '../../lib/api'
import { boards, postPath, type BoardPost, type Category } from '../../data/boards'
import Seo from '../common/Seo'
import styles from '../../assets/styles/Auth.module.css'
import mediaStyles from './Boards.module.css'

function Preview({ file }: { file: File }) {
  const [url, setUrl] = useState('')
  useEffect(() => { const next = URL.createObjectURL(file); setUrl(next); return () => URL.revokeObjectURL(next) }, [file])
  return <img src={url} alt={file.name} />
}
export default function BoardWrite({ category }: { category: Category }) {
  const { user, loading, canPost, refresh } = useAuth()
  const board = boards[category]
  const navigate = useNavigate()
  const [title, setTitle] = useState(''), [summary, setSummary] = useState(''), [date, setDate] = useState(''), [body, setBody] = useState('')
  const [files, setFiles] = useState<File[]>([]), [error, setError] = useState(''), [busy, setBusy] = useState(false)
  const submitting = useRef(false)
  if (loading) return <p>로그인 확인 중…</p>
  if (!user) return <Navigate to="/auth/login" replace />
  if (!canPost) return <section className={styles.card}><h2>글 게시 권한이 없습니다</h2><Link to={board.path}>목록으로</Link></section>
  const submit = async (event: FormEvent) => {
    event.preventDefault()
    if (submitting.current) return
    const paragraphs = body.split(/\n\s*\n/).map(p => p.trim()).filter(Boolean)
    if (!title.trim() || !paragraphs.length || paragraphs.length > 100 || paragraphs.some(p => p.length > 5000)) {
      setError('제목과 본문을 확인해 주세요. 문단은 100개, 각 문단은 5,000자까지 가능합니다.'); return
    }
    submitting.current = true; setBusy(true); setError('')
    const form = new FormData()
    form.set('post', JSON.stringify({ category, title: title.trim(), summary: summary.trim(), date: date.trim() || null, paragraphs }))
    files.forEach(file => form.append('files', file))
    try {
      const post = await api<BoardPost>('/api/posts/upload', { method: 'POST', body: form })
      navigate(postPath(post), { replace: true })
    } catch (e) { setError(e instanceof Error ? e.message : '게시하지 못했습니다.'); await refresh() }
    finally { submitting.current = false; setBusy(false) }
  }
  return <section className={styles.editor}>
    <Seo title={`${board.title} 작성`} description={`${board.title} 작성`} path={`${board.base}/new`} noindex />
    <h2>{board.title} 작성</h2>
    <form className={styles.form} onSubmit={submit}>
      <fieldset disabled={busy} className={mediaStyles.fields}>
        <label>제목<input required maxLength={200} value={title} onChange={e => setTitle(e.target.value)} /></label>
        <label>요약 · 소개 (선택)<input maxLength={500} value={summary} onChange={e => setSummary(e.target.value)} placeholder="강사, 참여자 등 간단한 소개" /></label>
        <label>활동 날짜 (선택)<input maxLength={50} value={date} onChange={e => setDate(e.target.value)} placeholder="예: 26.03 ~ 26.05 · 비워 두면 오늘 날짜" /></label>
        <label>본문<textarea required rows={10} value={body} onChange={e => setBody(e.target.value)} placeholder="빈 줄로 문단을 나눌 수 있습니다." /></label>
        <label>이미지 첨부 (선택)<input type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={e => {
          const selected = [...files, ...Array.from(e.target.files ?? [])]; e.target.value = ''
          if (selected.length > 20 || selected.some(f => f.size > 6 * 1024 * 1024) || selected.reduce((n, f) => n + f.size, 0) > 25 * 1024 * 1024) { setError('최대 20장, 파일당 6MB, 전체 25MB까지 첨부할 수 있습니다.'); return }
          if (selected.some(f => !['image/jpeg', 'image/png', 'image/webp'].includes(f.type))) { setError('JPG, PNG, WebP 파일을 선택해 주세요.'); return }
          setError(''); setFiles(selected)
        }} /></label>
        <p>JPG · PNG · WebP / 최대 20장, 파일당 6MB, 전체 25MB. 첫 번째 사진이 대표 이미지가 됩니다.</p>
        <div className={mediaStyles.previews}>{files.map((file, i) => <div key={`${i}-${file.name}`}><Preview file={file} /><span>{file.name}</span><button type="button" onClick={() => setFiles(current => current.filter((_, index) => index !== i))} aria-label={`${i + 1}번째 이미지 첨부 취소`}>첨부 취소</button></div>)}</div>
      </fieldset>
      {error && <p className={styles.error} role="alert">{error}</p>}
      <div className={styles.toolbar}><button className={styles.primary} disabled={busy}>{busy ? '이미지 업로드 및 게시 중…' : '게시하기'}</button>{!busy && <Link to={board.path}>취소</Link>}</div>
    </form>
  </section>
}
