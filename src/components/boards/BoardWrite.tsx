import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import { useAuth } from '../../auth/AuthContext'
import { readPage, withPage } from '../../lib/pagination'
import { imageSize } from '../../lib/compressImage'
import { isMp4File, isPdfFile, MAX_POST_TOTAL_BYTES } from '../../lib/prepareAttachment'
import { useImageCompression, compressionCancelled } from '../../hooks/useImageCompression'
import { api } from '../../lib/api'
import { boards, postPath, type BoardPost, type Category } from '../../data/boards'
import { isHaigoSemester, haigoSemesterPath } from '../../data/haigoSemesters'
import { isVideoUrl } from '../../data/gallery'
import { isPdfUrl } from '../../lib/media'
import Seo from '../common/Seo'
import styles from '../../assets/styles/Auth.module.css'
import mediaStyles from './Boards.module.css'

function Preview({ file }: { file: File }) {
  const [url, setUrl] = useState('')
  useEffect(() => { const next = URL.createObjectURL(file); setUrl(next); return () => URL.revokeObjectURL(next) }, [file])
  return isPdfFile(file) ? <a href={url} target="_blank" rel="noopener noreferrer">PDF 미리보기</a> : isMp4File(file) ? <video src={url} controls playsInline preload="metadata" aria-label={file.name} /> : <img src={url} alt={file.name} />
}
export default function BoardWrite({ category, editing = false }: { category: Category; editing?: boolean }) {
  const { user, loading, canPost, canEdit, refresh } = useAuth()
  const board = boards[category]
  const allowPdf = category === 'competition'
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const postId = params.get('id') ?? ''
  const page = readPage(params.get('page'))
  const semester = params.get('semester')
  const cancelPath = editing && postId ? withPage(`${board.base}/view?id=${encodeURIComponent(postId)}`, page)
    : category === 'haigo' && isHaigoSemester(semester) ? haigoSemesterPath(semester) : board.path
  const { compress, compressing, progress } = useImageCompression(`${category}:${editing}:${postId}`, true)
  const [original, setOriginal] = useState<(BoardPost & { revision: number }) | null>(null)
  const [retained, setRetained] = useState<string[]>([])
  const [cover, setCover] = useState('')
  const [fetching, setFetching] = useState(editing)
  const [loadError, setLoadError] = useState('')
  const [attempt, setAttempt] = useState(0)
  const [title, setTitle] = useState(''), [summary, setSummary] = useState(''), [date, setDate] = useState(''), [body, setBody] = useState('')
  const [files, setFiles] = useState<File[]>([]), [error, setError] = useState(''), [busy, setBusy] = useState(false)
  const submitting = useRef(false)
  useEffect(() => {
    let cancelled = false
    setTitle(''); setSummary(''); setDate(''); setBody(''); setFiles([]); setRetained([]); setCover(''); setOriginal(null); setError(''); setLoadError('')
    if (!editing) { setFetching(false); return }
    setFetching(true)
    if (!postId) { setLoadError('수정할 게시글을 찾을 수 없습니다.'); setFetching(false); return }
    api<BoardPost & { revision: number }>(`/api/posts/${encodeURIComponent(postId)}`).then(post => {
      if (cancelled) return
      if (post.category !== category) throw new Error('게시판과 게시글이 일치하지 않습니다.')
      if (!Number.isInteger(post.revision)) throw new Error('서버 업데이트 후 다시 시도해 주세요.')
      setOriginal(post); setTitle(post.title); setSummary(post.summary); setDate(post.date)
      setBody(post.paragraphs.join('\n\n')); setRetained(post.images); setCover(post.cover_image)
    }).catch(e => { if (!cancelled) setLoadError(e instanceof Error ? e.message : '게시글을 불러오지 못했습니다.') })
      .finally(() => { if (!cancelled) setFetching(false) })
    return () => { cancelled = true }
  }, [editing, postId, category, attempt])
  if (loading) return <p>로그인 확인 중…</p>
  if (!user) return <Navigate to="/auth/login" replace />
  if (editing ? !canEdit : !canPost) return <section className={styles.card}><h2>{editing ? '글 수정 권한이 없습니다' : '글 게시 권한이 없습니다'}</h2><Link to={board.path}>목록으로</Link></section>
  if (editing && fetching) return <p role="status">게시글을 불러오는 중…</p>
  if (editing && (loadError || !original)) return <section className={styles.card}><p role="alert">{loadError || '게시글을 찾을 수 없습니다.'}</p><button onClick={() => setAttempt(n => n + 1)}>다시 시도</button><Link to={cancelPath}>돌아가기</Link></section>
  const removeExisting = (url: string) => {
    if (!window.confirm('이 첨부파일을 제거하시겠습니까? 수정 내용을 저장하면 반영됩니다.')) return
    setRetained(current => current.filter(item => item !== url))
    if (cover === url) setCover('')
  }
  const chooseAttachments = async (incoming: File[]) => {
    if (!incoming.length || compressing || busy) return
    if (files.length + retained.length + incoming.length > 20) { setError('기존 파일과 새 파일을 합쳐 최대 20개까지 첨부할 수 있습니다.'); return }
    if (!allowPdf && incoming.some(isPdfFile)) { setError('PDF는 HYAI 대회 게시판에서 첨부할 수 있습니다.'); return }
    setError('')
    try {
      const compressed = await compress(incoming)
      const selected = [...files, ...compressed]
      if (selected.reduce((size, file) => size + file.size, 0) > MAX_POST_TOTAL_BYTES) {
        setError('새 첨부파일의 전체 용량이 50MB를 넘습니다. 첨부 수를 줄여 주세요.'); return
      }
      setFiles(selected)
    } catch (error) {
      if (!compressionCancelled(error)) setError(error instanceof Error ? error.message : '첨부파일을 처리하지 못했습니다.')
    }
  }
  const submit = async (event: FormEvent) => {
    event.preventDefault()
    if (submitting.current || compressing) return
    const paragraphs = body.split(/\n\s*\n/).map(p => p.trim()).filter(Boolean)
    if (!title.trim() || !paragraphs.length || paragraphs.length > 100 || paragraphs.some(p => p.length > 5000)) {
      setError('제목과 본문을 확인해 주세요. 문단은 100개, 각 문단은 5,000자까지 가능합니다.'); return
    }
    submitting.current = true; setBusy(true); setError('')
    const form = new FormData()
    form.set('post', JSON.stringify({ category, title: title.trim(), summary: summary.trim(), date: editing ? date.trim() : date.trim() || null, paragraphs, ...(editing && original ? { revision: original.revision, retained_images: retained, cover_image: cover } : {}) }))
    files.forEach(file => form.append('files', file))
    try {
      const post = await api<BoardPost>(editing ? `/api/posts/${encodeURIComponent(postId)}` : '/api/posts/upload', { method: editing ? 'PUT' : 'POST', body: form })
      navigate(withPage(postPath(post), editing ? page : 1), { replace: true })
    } catch (e) { setError(e instanceof Error ? e.message : (editing ? '수정하지 못했습니다.' : '게시하지 못했습니다.')); await refresh() }
    finally { submitting.current = false; setBusy(false) }
  }
  return <section className={styles.editor}>
    <Seo title={`${board.title} ${editing ? '수정' : '작성'}`} description={`${board.title} ${editing ? '수정' : '작성'}`} path={`${board.base}/${editing ? 'edit' : 'new'}`} noindex />
    <h2>{board.title} {editing ? '수정' : '작성'}</h2>
    <form className={styles.form} onSubmit={submit}>
      <fieldset disabled={busy || compressing} className={mediaStyles.fields}>
        <label>제목<input required maxLength={200} value={title} onChange={e => setTitle(e.target.value)} /></label>
        <label>요약 · 소개 (선택)<input maxLength={500} value={summary} onChange={e => setSummary(e.target.value)} placeholder="강사, 참여자 등 간단한 소개" /></label>
        <label>활동 날짜 (선택)<input maxLength={50} value={date} onChange={e => setDate(e.target.value)} placeholder={editing ? "예: 26.03 ~ 26.05" : "예: 26.03 ~ 26.05 · 비워 두면 오늘 날짜"} /></label>
        <label>본문<textarea required rows={10} value={body} onChange={e => setBody(e.target.value)} placeholder="빈 줄로 문단을 나눌 수 있습니다." /></label>
        {editing && (retained.length > 0 || cover) && <div>
          <p>기존 첨부파일 · 제거한 파일은 저장할 때 반영됩니다.</p>
          <div className={mediaStyles.previews}>
            {cover && !retained.includes(cover) && <div>{isVideoUrl(cover) ? <video src={cover} controls playsInline preload="metadata" /> : <img src={cover} alt="기존 대표 이미지" />}<span>대표 이미지</span><button type="button" onClick={() => removeExisting(cover)}>대표 이미지 제거</button></div>}
            {retained.map((url, index) => <div key={`${url}-${index}`}>
              {isPdfUrl(url) ? <a href={url} target="_blank" rel="noopener noreferrer">PDF 첨부 {index + 1} 열기</a> : isVideoUrl(url) ? <video src={url} controls playsInline preload="metadata" aria-label={`기존 영상 ${index + 1}`} /> : <img src={url} alt={`기존 첨부 ${index + 1}`} />}
              <span>{cover === url ? '대표 이미지 · ' : ''}첨부 {index + 1}</span>
              <button type="button" onClick={() => removeExisting(url)} aria-label={`기존 첨부 ${index + 1} 제거`}>첨부 제거</button>
            </div>)}
          </div>
        </div>}
        <label>{allowPdf ? 'PDF·이미지·동영상 첨부 (선택)' : '이미지·동영상 첨부 (선택)'}<input type="file" accept={`image/jpeg,image/png,image/webp,video/mp4,.mp4${allowPdf ? ',application/pdf,.pdf' : ''}`} multiple onChange={e => {
          const incoming = Array.from(e.target.files ?? []); e.target.value = ''
          void chooseAttachments(incoming)
        }} /></label>
        {allowPdf && <p>PDF는 파일당 50MB, 최대 500쪽까지 가능합니다. 암호가 없는 PDF를 올리면 상세 화면에서 PDF를 바로 읽을 수 있습니다.</p>}
        <p>JPG · PNG · WebP · MP4 / 최대 20개. 사진은 자동 압축 후 파일당 6MB, MP4는 파일당 50MB까지 가능합니다. 새 첨부파일 합계는 50MB까지이며 영상은 원본으로 업로드됩니다. {cover ? '기존 대표 이미지를 유지합니다.' : '첫 번째 사진이 대표 이미지가 됩니다.'}</p>
        <div className={mediaStyles.previews}>{files.map((file, i) => <div key={`${i}-${file.name}`}><Preview file={file} /><span>{file.name} · {imageSize(file.size)}</span><button type="button" onClick={() => setFiles(current => current.filter((_, index) => index !== i))} aria-label={`${i + 1}번째 첨부파일 취소`}>첨부 취소</button></div>)}</div>
      </fieldset>
      {compressing && <p role="status">첨부파일 준비 중… {progress}%</p>}
      {error && <p className={styles.error} role="alert">{error}</p>}
      <div className={styles.toolbar}><button className={styles.primary} disabled={busy || compressing}>{busy ? (editing ? '수정 저장 중…' : '첨부파일 업로드 및 게시 중…') : (editing ? '수정 저장' : '게시하기')}</button>{!busy && <Link to={cancelPath}>취소</Link>}</div>
    </form>
  </section>
}
