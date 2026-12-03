import { useEffect, useRef, useState } from 'react'
import { Document, Page, pdfjs } from 'react-pdf'
import type { PDFDocumentProxy } from 'pdfjs-dist'
import 'react-pdf/dist/Page/TextLayer.css'
import 'react-pdf/dist/Page/AnnotationLayer.css'
import styles from './PdfViewer.module.css'

pdfjs.GlobalWorkerOptions.workerSrc = new URL('pdfjs-dist/build/pdf.worker.min.mjs', import.meta.url).toString()
const pdfOptions = { cMapUrl: '/pdfjs/cmaps/', cMapPacked: true, standardFontDataUrl: '/pdfjs/standard_fonts/', wasmUrl: '/pdfjs/wasm/' }

export default function PdfReader({ url }: { url: string }) {
  const container = useRef<HTMLDivElement>(null)
  const viewport = useRef<HTMLDivElement>(null)
  const [availableWidth, setAvailableWidth] = useState(0)
  const [count, setCount] = useState(0)
  const [current, setCurrent] = useState(1)
  const [pageInput, setPageInput] = useState('1')
  const [zoom, setZoom] = useState(100)
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    const element = container.current
    if (!element) return
    const observer = new ResizeObserver(([entry]) => setAvailableWidth(Math.floor(entry.contentRect.width)))
    observer.observe(element)
    return () => observer.disconnect()
  }, [])
  useEffect(() => {
    setPageInput(String(current))
    viewport.current?.scrollTo({ top: 0, left: 0 })
  }, [current])

  const ready = count > 0 && !error
  const pageWidth = Math.max(1, Math.floor(Math.min(1200, availableWidth - 32) * zoom / 100))
  const goTo = (page: number) => setCurrent(Math.max(1, Math.min(count, page)))
  const loaded = (pdf: PDFDocumentProxy) => {
    if (pdf.numPages < 1 || pdf.numPages > 500) {
      setError('1~500쪽 PDF만 표시할 수 있습니다. PDF 원본을 열어 주세요.')
      return
    }
    setCount(pdf.numPages)
  }

  return <div ref={container} className={styles.reader}>
    {ready && <div className={styles.toolbar}>
      <div className={styles.controls}>
        <button type="button" disabled={current === 1} onClick={() => goTo(current - 1)}>이전 쪽</button>
        <span aria-live="polite">{current} / {count}쪽</span>
        <button type="button" disabled={current === count} onClick={() => goTo(current + 1)}>다음 쪽</button>
      </div>
      <form className={styles.controls} onSubmit={event => {
        event.preventDefault()
        const number = Number(pageInput)
        if (Number.isInteger(number) && number >= 1 && number <= count) goTo(number)
      }}>
        <label>페이지 <input type="number" min={1} max={count} required value={pageInput} onChange={event => setPageInput(event.target.value)} /></label>
        <button type="submit">이동</button>
      </form>
      <div className={styles.controls} role="group" aria-label="PDF 확대 및 축소">
        <button type="button" disabled={zoom <= 50} onClick={() => setZoom(value => value - 25)}>축소</button>
        <span aria-live="polite">{zoom}%</span>
        <button type="button" disabled={zoom >= 200} onClick={() => setZoom(value => value + 25)}>확대</button>
        <button type="button" onClick={() => { setZoom(100); viewport.current?.scrollTo({ top: 0, left: 0 }) }}>폭 맞춤</button>
      </div>
    </div>}
    {error ? <div role="alert" className={styles.message}>
      <p>{error}</p>
      <button type="button" onClick={() => { setError(''); setCount(0); setCurrent(1); setAttempt(n => n + 1) }}>다시 시도</button>
    </div> : <div ref={viewport} className={styles.viewport} tabIndex={0} role="region" aria-label="PDF 문서. 좌우 방향키로 페이지 이동"
      onKeyDown={event => {
        if (!ready || event.target !== event.currentTarget) return
        if (event.key === 'ArrowLeft') { event.preventDefault(); goTo(current - 1) }
        if (event.key === 'ArrowRight') { event.preventDefault(); goTo(current + 1) }
      }}>
      <Document key={attempt} file={url} options={pdfOptions} onLoadSuccess={loaded}
        className={styles.document} externalLinkTarget="_blank" externalLinkRel="noopener noreferrer"
        onItemClick={({ pageNumber }) => { if (pageNumber) goTo(pageNumber) }}
        onLoadError={() => setError('PDF를 불러오지 못했습니다. 다시 시도하거나 PDF 원본을 열어 주세요.')}
        onSourceError={() => setError('PDF 주소에 접근할 수 없습니다. PDF 원본을 확인해 주세요.')}
        onPassword={() => setError('암호가 설정된 PDF입니다. PDF 원본을 열어 주세요.')}
        loading={<p role="status" className={styles.message}>PDF를 불러오는 중…</p>}>
        {ready && availableWidth > 0 && <Page key={current} pageNumber={current} width={pageWidth}
          devicePixelRatio={Math.min(window.devicePixelRatio || 1, 2)}
          renderTextLayer renderAnnotationLayer
          loading={<p role="status" className={styles.message}>페이지를 불러오는 중…</p>}
          error={<p role="alert" className={styles.message}>페이지를 표시하지 못했습니다. PDF 원본을 열어 주세요.</p>} />}
      </Document>
    </div>}
    {ready && <p className={styles.hint}>문서를 선택하면 좌우 방향키로 페이지를 이동할 수 있습니다.</p>}
  </div>
}
