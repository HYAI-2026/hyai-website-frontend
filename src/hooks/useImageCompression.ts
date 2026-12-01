import { useEffect, useRef, useState } from 'react'
import { compressUploadImage } from '../lib/compressImage'
import { prepareAttachment } from '../lib/prepareAttachment'

export function useImageCompression(context: string, allowVideo = false) {
  const active = useRef<AbortController | null>(null)
  const [compressing, setCompressing] = useState(false)
  const [progress, setProgress] = useState(0)
  useEffect(() => {
    setCompressing(false); setProgress(0)
    return () => { active.current?.abort(); active.current = null }
  }, [context])
  const compress = async (files: File[]) => {
    if (active.current) throw new Error('첨부파일 처리 중입니다. 잠시 기다려 주세요.')
    const controller = new AbortController(); active.current = controller
    setCompressing(true); setProgress(0)
    try {
      const result: File[] = []
      // Decode one source at a time to avoid holding many full-resolution photos in memory.
      for (const [index, file] of files.entries()) {
        const prepare = allowVideo ? prepareAttachment : compressUploadImage
        result.push(await prepare(file, controller.signal, percentage => {
          if (active.current === controller) setProgress(Math.round((index * 100 + percentage) / files.length))
        }))
      }
      controller.signal.throwIfAborted()
      return result
    } finally {
      if (active.current === controller) { active.current = null; setCompressing(false) }
    }
  }
  return { compress, compressing, progress }
}
export const compressionCancelled = (error: unknown) => error instanceof DOMException && error.name === 'AbortError'
