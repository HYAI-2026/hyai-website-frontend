import workerLibraryUrl from 'browser-image-compression/dist/browser-image-compression.js?url'

export const MAX_UPLOAD_BYTES = 6 * 1024 * 1024
export const MAX_UPLOAD_TOTAL_BYTES = 25 * 1024 * 1024
const supported = ['image/jpeg', 'image/png', 'image/webp']
export function imageSize(bytes: number): string {
  return bytes >= 1024 * 1024 ? `${(bytes / (1024 * 1024)).toFixed(2)}MB` : `${Math.max(1, Math.round(bytes / 1024))}KB`
}
export async function compressUploadImage(file: File, signal: AbortSignal, onProgress: (value: number) => void): Promise<File> {
  const extension = file.name.split('.').pop()?.toLowerCase()
  const inferred = extension === 'jpg' || extension === 'jpeg' ? 'image/jpeg' : extension === 'png' ? 'image/png' : extension === 'webp' ? 'image/webp' : ''
  const mime = file.type === 'image/jpg' ? 'image/jpeg' : file.type || inferred
  if (!supported.includes(mime)) throw new Error(`${file.name}: JPG, PNG, WebP 파일을 선택해 주세요.`)
  if (file.size === 0) throw new Error(`${file.name}: 비어 있는 이미지 파일입니다.`)
  signal.throwIfAborted()
  const { default: imageCompression } = await import('browser-image-compression')
  const source = file.type === mime ? file : new File([file], file.name, { type: mime, lastModified: file.lastModified })
  let compressed: File
  try {
    compressed = await imageCompression(source, {
      maxSizeMB: 1, maxWidthOrHeight: 2560, initialQuality: 0.85,
      useWebWorker: true, libURL: new URL(workerLibraryUrl, window.location.href).href,
      preserveExif: false, signal, onProgress,
    })
  } catch {
    signal.throwIfAborted()
    throw new Error(`${file.name}: 사진을 처리하지 못했습니다. 정상적인 JPG, PNG, WebP 파일인지 확인해 주세요.`)
  }
  signal.throwIfAborted()
  if (!supported.includes(compressed.type) || !compressed.size || compressed.size > MAX_UPLOAD_BYTES) {
    throw new Error(`${file.name}: 압축 후에도 업로드할 수 없습니다. 사진 크기를 줄여 다시 선택해 주세요.`)
  }
  const suffix = compressed.type === 'image/jpeg' ? 'jpg' : compressed.type.split('/')[1]
  const name = compressed.type === mime ? file.name : `${file.name.replace(/\.[^.]+$/, '')}.${suffix}`
  return new File([compressed], name, { type: compressed.type, lastModified: file.lastModified })
}
