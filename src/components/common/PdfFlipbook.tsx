import { lazy, Suspense, useEffect, useState } from 'react'

// PDF.js requires browser APIs. Keep it out of the static-rendering path.
const PdfFlipbookReader = lazy(() => import('./PdfFlipbookReader'))

export default function PdfFlipbook({ url, title }: { url: string; title: string }) {
  const [mounted, setMounted] = useState(false)
  useEffect(() => { setMounted(true) }, [])
  return <section aria-label={title}>
    <h3>{title}</h3>
    <p><a href={url} target="_blank" rel="noopener noreferrer">PDF 원본 열기</a></p>
    {mounted && <Suspense fallback={<p role="status">PDF 뷰어를 불러오는 중…</p>}>
      <PdfFlipbookReader key={url} url={url} />
    </Suspense>}
  </section>
}
