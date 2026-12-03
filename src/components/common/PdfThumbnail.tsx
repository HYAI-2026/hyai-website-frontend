import { lazy, Suspense } from 'react'
import { useNearViewport } from '../../hooks/useNearViewport'
import styles from './PdfThumbnail.module.css'

const PdfThumbnailPage = lazy(() => import('./PdfThumbnailPage'))

export default function PdfThumbnail({ url }: { url: string }) {
  const { ref, near } = useNearViewport('300px 0px')
  const placeholder = <span className={styles.placeholder}>PDF 자료</span>
  return <div ref={ref} className={styles.frame} role="img" aria-label="발표자료 PDF 첫 페이지">
    {near ? <Suspense fallback={placeholder}><PdfThumbnailPage key={url} url={url} /></Suspense> : placeholder}
  </div>
}
