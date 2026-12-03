import { useEffect, useRef, useState } from 'react'
import type { PDFPageProxy } from 'pdfjs-dist'
import { Document, Page, pdfOptions } from './pdfRuntime'
import styles from './PdfThumbnail.module.css'

export default function PdfThumbnailPage({ url }: { url: string }) {
  const container = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState({ width: 0, height: 0 })
  const [ratio, setRatio] = useState(1 / Math.SQRT2)
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    if (!container.current) return
    const observer = new ResizeObserver(([entry]) => setSize({ width: entry.contentRect.width, height: entry.contentRect.height }))
    observer.observe(container.current)
    return () => observer.disconnect()
  }, [])
  const placeholder = <span className={styles.placeholder}>PDF 자료</span>
  const width = Math.max(1, Math.floor(Math.min(size.width, size.height * ratio)))
  return <div ref={container} className={styles.page}>
    {failed ? placeholder : <Document file={url} options={pdfOptions} loading={placeholder} error={placeholder}
      onLoadError={() => setFailed(true)} onSourceError={() => setFailed(true)} onPassword={() => setFailed(true)}>
      {size.width > 0 && <Page pageNumber={1} width={width} devicePixelRatio={1.5}
        renderTextLayer={false} renderAnnotationLayer={false} loading={placeholder} error={placeholder}
        onLoadSuccess={(page: PDFPageProxy) => { const viewport = page.getViewport({ scale: 1 }); setRatio(viewport.width / viewport.height) }} />}
    </Document>}
  </div>
}
