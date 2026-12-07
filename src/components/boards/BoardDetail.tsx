import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { useAuth } from '../../auth/AuthContext'
import { readPage, withPage } from '../../lib/pagination'
import { api } from '../../lib/api'
import authStyles from '../../assets/styles/Auth.module.css'
import useEmblaCarousel from 'embla-carousel-react'
import { boards, fetchBoardPost, postPath, thumbnail, type BoardPost, type Category } from '../../data/boards'
import { mogakcoSemester, mogakcoSemesterPath } from '../../data/mogakcoSemesters'
import { haigoSemester, haigoSemesterPath } from '../../data/haigoSemesters'
import { isVideoUrl } from '../../data/gallery'
import PdfViewer from '../common/PdfViewer'
import { isPdfUrl } from '../../lib/media'
import LazyVideo from '../common/LazyVideo'
import Seo from '../common/Seo'
import StructuredData from '../common/StructuredData'
import { SITE } from '../../seo/site'
import styles from '../../assets/styles/StudyContent.module.css'
import carouselStyles from '../../assets/styles/HaigoDetail.module.css'

export default function BoardDetail({ category }: { category: Category }) {
  const board = boards[category]
  const { itemId, lectureId } = useParams()
  const routeId = itemId ?? lectureId
  const [params] = useSearchParams()
  const postId = routeId ? (category === 'news' ? routeId : `${category}--${routeId}`) : params.get('id') ?? ''
  const navigate = useNavigate()
  const { canEdit, canDelete, refresh } = useAuth()
  const [post, setPost] = useState<BoardPost | null>()
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [deleting, setDeleting] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [deleted, setDeleted] = useState(false)

  useEffect(() => {
    let cancelled = false
    setLoading(true); setError(''); setPost(undefined); setConfirmDelete(false); setDeleted(false)
    fetchBoardPost(category, postId)
      .then((next) => {
        if (!cancelled) setPost(next)
      })
      .catch((err) => {
        console.error('Failed to load news post', err)
        if (!cancelled) setError('게시글을 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.')
      })
      .finally(() => { if (!cancelled) setLoading(false) })
    return () => {
      cancelled = true
    }
  }, [category, postId])

  const semester = category === 'mogakco' && post ? mogakcoSemester(post) : undefined
  const page = readPage(params.get('page'))
  const listPath = withPage(category === 'haigo' && post ? haigoSemesterPath(haigoSemester(post)) : semester ? mogakcoSemesterPath(semester) : board.path, page)

  if (deleted) return <section className={styles.panel}><p role="status">게시글은 삭제되었습니다. 첨부파일 정리는 서버에서 자동으로 재시도합니다.</p><Link to={listPath}>목록으로</Link></section>
  if (loading) return <p aria-live="polite">게시글을 불러오는 중…</p>
  if (!post) return <section className={styles.panel}><h2>{error || '게시글이 없거나 삭제되었습니다.'}</h2><Link to={listPath}>목록으로</Link></section>
  const remove = async () => {
    setDeleting(true); setError('')
    try {
      const result = await api<{ cleanup_pending?: boolean } | undefined>(`/api/posts/${encodeURIComponent(post.id)}`, { method: 'DELETE' })
      if (result?.cleanup_pending) setDeleted(true)
      else navigate(listPath, { replace: true })
    }
    catch (e) { setError(e instanceof Error ? e.message : '삭제하지 못했습니다.'); await refresh() }
    finally { setDeleting(false) }
  }

  const description = post.paragraphs[0] ?? `${post.title} 소식입니다.`
  const imageUrl = thumbnail(post)
    ? thumbnail(post).startsWith('http')
      ? thumbnail(post)
      : `${SITE.host}${thumbnail(post)}`
    : undefined
  const articleStructuredData = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: post.title,
    description,
    image: imageUrl,
    author: { '@type': 'Organization', name: 'HYAI' },
    publisher: { '@type': 'Organization', name: 'HYAI' },
    mainEntityOfPage: `${SITE.host}${postPath(post)}`,
  }

  return (
    <section className={styles.panel}>
      <Seo
        title={post.title}
        description={description}
        path={postPath(post)}
        image={thumbnail(post) || undefined}
      />
      <StructuredData data={articleStructuredData} />
      <Link to={listPath}>← 목록으로</Link>
      <h2 className={styles.heading}>{post.title}</h2>
      {post.summary && <p className={styles.detailMeta}>{post.summary}</p>}
      {canEdit && <div className={authStyles.toolbar}><Link className={authStyles.primary} to={withPage(`${board.base}/edit?id=${encodeURIComponent(post.id)}`, page)}>글 수정</Link></div>}
      {canDelete && <div className={authStyles.toolbar}>
        {confirmDelete ? <div role="alertdialog" aria-label="게시글 삭제 확인"><span>이 글을 정말 삭제하시겠습니까? 삭제 후 복구할 수 없습니다.</span><button className={authStyles.danger} disabled={deleting} onClick={() => void remove()}>{deleting ? '삭제 중…' : '삭제 확인'}</button><button className={authStyles.secondary} disabled={deleting} onClick={() => setConfirmDelete(false)}>취소</button></div>
          : <button className={authStyles.danger} onClick={() => setConfirmDelete(true)}>글 삭제</button>}
      </div>}
      {error && <p role="alert" className={authStyles.error}>{error}</p>}
      <p className={styles.detailMeta}>
        <span className={styles.detailDate}>{post.date}</span>
      </p>
      {post.images.some(url => !isPdfUrl(url)) ? (
        <NewsImageCarousel images={post.images.filter(url => !isPdfUrl(url))} label={post.title} />
      ) : null}
      {post.images.filter(isPdfUrl).map((url, index) => <PdfViewer key={url} url={url} title={`${post.title} · PDF ${index + 1}`} />)}
      <div className={`${styles.text} ${styles.newsText}`}>
        {post.paragraphs.map((paragraph) => (
          <p key={paragraph}>{linkify(paragraph)}</p>
        ))}
      </div>
    </section>
  )
}

function linkify(text: string) {
  return text.split(/(https?:\/\/\S+)/g).map((part, index) =>
    /^https?:\/\//.test(part) ? (
      <a key={index} href={part} target="_blank" rel="noopener noreferrer">
        {part}
      </a>
    ) : (
      part
    ),
  )
}

function NewsImageCarousel({ images, label }: { images: string[]; label: string }) {
  const [emblaRef, emblaApi] = useEmblaCarousel({ loop: true })
  const [selected, setSelected] = useState(0)

  useEffect(() => {
    if (!emblaApi) return
    emblaApi.reInit()
    const onSelect = () => setSelected(emblaApi.selectedScrollSnap())
    onSelect()
    emblaApi.on('select', onSelect)
    return () => {
      emblaApi.off('select', onSelect)
    }
  }, [emblaApi, images])

  return (
    <div className={carouselStyles.carousel}>
      <div className={carouselStyles.viewport} ref={emblaRef}>
        <div className={carouselStyles.container}>
          {images.map((image, index) => (
            <div className={carouselStyles.slide} key={image}>
              {isVideoUrl(image) ? <LazyVideo src={image} label={`${label} 영상 ${index + 1}`} /> : <img
                src={image}
                alt={`${label} 사진 ${index + 1}`}
                loading="lazy"
                decoding="async"
              />}
            </div>
          ))}
        </div>
      </div>
      <div className={carouselStyles.controls}>
        <button
          type="button"
          className={carouselStyles.arrow}
          onClick={() => emblaApi?.scrollPrev()}
          aria-label="이전 첨부파일"
        >
          <Chevron direction="left" />
        </button>
        <span className={carouselStyles.counter}>
          <strong>{selected + 1}</strong> / {images.length}
        </span>
        <button
          type="button"
          className={carouselStyles.arrow}
          onClick={() => emblaApi?.scrollNext()}
          aria-label="다음 첨부파일"
        >
          <Chevron direction="right" />
        </button>
      </div>
    </div>
  )
}

function Chevron({ direction }: { direction: 'left' | 'right' }) {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d={direction === 'left' ? 'M15 6l-6 6 6 6' : 'M9 6l6 6-6 6'}
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}
