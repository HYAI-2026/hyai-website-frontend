import { useEffect, useRef, useState } from 'react'
import type { PDFDocumentProxy, PDFPageProxy } from 'pdfjs-dist'
import { Document, Page, pdfOptions } from './pdfRuntime'
import { useNearViewport } from '../../hooks/useNearViewport'
import 'react-pdf/dist/Page/TextLayer.css'
import 'react-pdf/dist/Page/AnnotationLayer.css'
import styles from './PdfViewer.module.css'

function PdfSheet({ number, count, width, initialRatio }: { number: number; count: number; width: number; initialRatio: number }) {
  const { ref, near } = useNearViewport()
  const [ratio, setRatio] = useState(initialRatio)
  const loaded = (page: PDFPageProxy) => {
    const viewport = page.getViewport({ scale: 1 })
    setRatio(viewport.width / viewport.height)
  }
  return <div className={styles.sheet} data-pdf-page={number} role="group" aria-label={`${number}쪽`}>
    <div ref={ref} className={styles.paper} style={{ aspectRatio: ratio }}>
      {near ? <Page pageNumber={number} width={width} onLoadSuccess={loaded}
        devicePixelRatio={Math.min(window.devicePixelRatio || 1, 2)}
        renderTextLayer renderAnnotationLayer
        loading={<p className={styles.placeholder} role="status">{number}쪽을 불러오는 중…</p>}
        error={<p className={styles.placeholder} role="alert">{number}쪽을 표시하지 못했습니다. PDF 원본을 열어 주세요.</p>} />
        : <span className={styles.placeholder}>{number}쪽</span>}
    </div>
    <p className={styles.pageNumber}>{number} / {count}</p>
  </div>
}

export default function PdfReader({ url }: { url: string }) {
  const container = useRef<HTMLDivElement>(null)
  const active = useRef(true)
  const [width, setWidth] = useState(0)
  const [document, setDocument] = useState<{ count: number; ratio: number } | null>(null)
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    active.current = true
    const element = container.current
    if (!element) return
    const observer = new ResizeObserver(([entry]) => setWidth(Math.floor(entry.contentRect.width)))
    observer.observe(element)
    return () => { active.current = false; observer.disconnect() }
  }, [])

  const loaded = async (pdf: PDFDocumentProxy) => {
    if (pdf.numPages < 1 || pdf.numPages > 500) {
      setError('1~500쪽 PDF만 표시할 수 있습니다. PDF 원본을 열어 주세요.')
      return
    }
    try {
      const page = await pdf.getPage(1)
      const viewport = page.getViewport({ scale: 1 })
      if (active.current) setDocument({ count: pdf.numPages, ratio: viewport.width / viewport.height })
    } catch {
      if (active.current) setError('PDF 페이지를 불러오지 못했습니다. 다시 시도해 주세요.')
    }
  }

  return <div ref={container} className={styles.reader}>
    {error ? <div role="alert" className={styles.message}>
      <p>{error}</p>
      <button type="button" onClick={() => { setError(''); setDocument(null); setAttempt(n => n + 1) }}>다시 시도</button>
    </div> : <Document key={attempt} file={url} options={pdfOptions} onLoadSuccess={loaded}
      className={styles.document} externalLinkTarget="_blank" externalLinkRel="noopener noreferrer"
      onItemClick={({ pageNumber }) => {
        if (pageNumber) container.current?.querySelector(`[data-pdf-page="${pageNumber}"]`)?.scrollIntoView({ block: 'start' })
      }}
      onLoadError={() => setError('PDF를 불러오지 못했습니다. 다시 시도하거나 PDF 원본을 열어 주세요.')}
      onSourceError={() => setError('PDF 주소에 접근할 수 없습니다. PDF 원본을 확인해 주세요.')}
      onPassword={() => setError('암호가 설정된 PDF입니다. PDF 원본을 열어 주세요.')}
      loading={<p role="status" className={styles.message}>PDF를 불러오는 중…</p>}>
      {document && width > 0 && Array.from({ length: document.count }, (_, index) =>
        <PdfSheet key={index} number={index + 1} count={document.count} width={width} initialRatio={document.ratio} />)}
    </Document>}
  </div>
}
