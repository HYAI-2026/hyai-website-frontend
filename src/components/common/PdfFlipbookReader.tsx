import { createContext, forwardRef, useContext, useEffect, useImperativeHandle, useMemo, useRef, useState, type ComponentProps } from 'react'
import HTMLFlipBook from 'react-pageflip'
import { Document, Page, pdfjs } from 'react-pdf'
import type { PDFDocumentProxy, PDFPageProxy } from 'pdfjs-dist'
import styles from './PdfFlipbook.module.css'

pdfjs.GlobalWorkerOptions.workerSrc = new URL('pdfjs-dist/build/pdf.worker.min.mjs', import.meta.url).toString()
const pdfOptions = { cMapUrl: '/pdfjs/cmaps/', cMapPacked: true, standardFontDataUrl: '/pdfjs/standard_fonts/', wasmUrl: '/pdfjs/wasm/' }
const VisiblePage = createContext(0)

const Sheet = forwardRef<HTMLDivElement, { number: number; width: number; height: number }>(function Sheet({ number, width, height }, ref) {
  const current = useContext(VisiblePage)
  const [ratio, setRatio] = useState(1 / Math.SQRT2)
  // Keep only nearby canvases mounted, including both sides of the next flip.
  const visible = Math.abs(number - 1 - current) <= 3
  return <div ref={ref} className={styles.sheet} aria-label={`${number}쪽`}>
    <div className={styles.pageContent}>
      {visible ? <Page pageNumber={number} width={Math.min(width - 16, (height - 40) * ratio)}
        devicePixelRatio={Math.min(window.devicePixelRatio || 1, 2)}
        renderTextLayer={false} renderAnnotationLayer={false}
        onLoadSuccess={(page: PDFPageProxy) => { const size = page.getViewport({ scale: 1 }); setRatio(size.width / size.height) }}
        loading={<span>페이지를 불러오는 중…</span>}
        error={<span>페이지를 표시하지 못했습니다. PDF 원본을 열어 주세요.</span>} /> : <span>{number}쪽</span>}
    </div>
    <span className={styles.pageNumber}>{number}</span>
  </div>
})

type BookHandle = { pageFlip: () => { flipPrev: () => void; flipNext: () => void; turnToPage: (page: number) => void; destroy: () => void } | undefined }

const ManagedBook = forwardRef<BookHandle, ComponentProps<typeof HTMLFlipBook>>(function ManagedBook(props, ref) {
  const inner = useRef<BookHandle>(null)
  useImperativeHandle(ref, () => ({ pageFlip: () => inner.current?.pageFlip() }), [])
  useEffect(() => {
    const handle = inner.current
    // react-pageflip does not clean up its engine. The wrapper is removed by React
    // before this passive cleanup so destroy() can safely remove the owned DOM.
    return () => handle?.pageFlip()?.destroy()
  }, [])
  return <div><HTMLFlipBook {...props} ref={inner} /></div>
})

export default function PdfFlipbookReader({ url }: { url: string }) {
  const container = useRef<HTMLDivElement>(null)
  const book = useRef<BookHandle>(null)
  const [availableWidth, setAvailableWidth] = useState(0)
  const [count, setCount] = useState(0)
  const [current, setCurrent] = useState(0)
  const [pageInput, setPageInput] = useState('1')
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    const element = container.current
    if (!element) return
    const observer = new ResizeObserver(([entry]) => setAvailableWidth(Math.floor(entry.contentRect.width)))
    observer.observe(element)
    return () => observer.disconnect()
  }, [])
  useEffect(() => { setPageInput(String(current + 1)) }, [current])
  const spread = availableWidth >= 640
  const width = Math.max(100, Math.min(480, Math.floor(availableWidth / (spread ? 2 : 1))))
  const height = Math.round(width * Math.SQRT2)
  const sheets = useMemo(() => Array.from({ length: count }, (_, index) => <Sheet key={index} number={index + 1} width={width} height={height} />), [count, width, height])
  const ready = count > 0 && !error
  const lastVisible = spread && current > 0 ? Math.min(count, current + 2) : current + 1
  const previous = () => book.current?.pageFlip()?.flipPrev()
  const next = () => book.current?.pageFlip()?.flipNext()
  const loaded = (pdf: PDFDocumentProxy) => {
    if (pdf.numPages > 500) { setError('500쪽 이하의 PDF만 책 보기로 표시할 수 있습니다. PDF 원본을 열어 주세요.'); return }
    setCount(pdf.numPages)
  }
  return <div ref={container} className={styles.reader}>
    {error ? <div role="alert"><p>{error}</p><button type="button" onClick={() => { setError(''); setCount(0); setCurrent(0); setAttempt(n => n + 1) }}>다시 시도</button></div> :
      <Document key={attempt} file={url} options={pdfOptions} onLoadSuccess={loaded}
        onLoadError={() => setError('PDF를 불러오지 못했습니다. 다시 시도하거나 PDF 원본을 열어 주세요.')}
        onSourceError={() => setError('PDF 주소에 접근할 수 없습니다. PDF 원본을 확인해 주세요.')}
        onPassword={() => setError('암호가 설정된 PDF입니다. PDF 원본을 열어 주세요.')}
        loading={<p role="status">PDF를 불러오는 중…</p>}>
        {ready && availableWidth > 0 && <div className={styles.bookStage} tabIndex={0} role="group" aria-label="PDF 책 보기. 좌우 방향키로 페이지 넘기기"
          onKeyDown={event => {
            if (event.key === 'ArrowLeft') { event.preventDefault(); previous() }
            if (event.key === 'ArrowRight') { event.preventDefault(); next() }
          }}>
          <VisiblePage.Provider value={current}>
            <ManagedBook key={`${width}:${spread}`} ref={book} width={width} height={height} size="fixed"
              minWidth={100} maxWidth={480} minHeight={140} maxHeight={680}
              startPage={current} drawShadow flippingTime={600} usePortrait={!spread} startZIndex={0}
              autoSize maxShadowOpacity={0.25} showCover mobileScrollSupport clickEventForward
              useMouseEvents swipeDistance={30} showPageCorners disableFlipByClick={false}
              className={styles.book} style={{ margin: '0 auto' }}
              onInit={event => setCurrent(event.object.getCurrentPageIndex())}
              onFlip={event => setCurrent(event.data)}>
              {sheets}
            </ManagedBook>
          </VisiblePage.Provider>
        </div>}
      </Document>}
    {ready && <>
      <div className={styles.controls}>
        <button type="button" disabled={current === 0} onClick={previous}>이전 쪽</button>
        <span aria-live="polite">{current + 1}{lastVisible > current + 1 ? `–${lastVisible}` : ''} / {count}쪽</span>
        <button type="button" disabled={lastVisible >= count} onClick={next}>다음 쪽</button>
      </div>
      <form className={styles.jump} onSubmit={event => {
        event.preventDefault()
        const number = Number(pageInput)
        if (Number.isInteger(number) && number >= 1 && number <= count) book.current?.pageFlip()?.turnToPage(number - 1)
      }}>
        <label>페이지 <input type="number" min={1} max={count} required value={pageInput} onChange={event => setPageInput(event.target.value)} /></label>
        <button type="submit">이동</button>
      </form>
      <p className={styles.hint}>모서리를 누르거나 좌우로 드래그해 넘겨 보세요. 책을 선택하면 방향키로도 넘길 수 있습니다.</p>
    </>}
  </div>
}
