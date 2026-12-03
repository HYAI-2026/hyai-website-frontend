import { compressUploadImage } from './compressImage'

export const MAX_VIDEO_BYTES = 50 * 1024 * 1024
export const MAX_POST_TOTAL_BYTES = 50 * 1024 * 1024
export const MAX_PDF_BYTES = 50 * 1024 * 1024
export const isPdfFile = (file: File) => file.type === 'application/pdf' || /\.pdf$/i.test(file.name)
export const isMp4File = (file: File) => file.type === 'video/mp4' || /\.mp4$/i.test(file.name)

export async function prepareAttachment(file: File, signal: AbortSignal, onProgress: (value: number) => void): Promise<File> {
  signal.throwIfAborted()
  if (isPdfFile(file)) {
    if (!['', 'application/pdf', 'application/octet-stream'].includes(file.type)) {
      throw new Error(`${file.name}: PDF 형식으로 저장한 파일을 선택해 주세요.`)
    }
    if (!file.size || file.size > MAX_PDF_BYTES) throw new Error(`${file.name}: PDF는 0바이트보다 크고 50MB 이하여야 합니다.`)
    const header = await file.slice(0, 5).text()
    signal.throwIfAborted()
    if (header !== '%PDF-') throw new Error(`${file.name}: 올바른 PDF 파일이 아닙니다.`)
    onProgress(100)
    return file.type === 'application/pdf' ? file : new File([file], file.name, { type: 'application/pdf', lastModified: file.lastModified })
  }
  if (!isMp4File(file)) return compressUploadImage(file, signal, onProgress)
  if (!['', 'video/mp4', 'application/octet-stream'].includes(file.type)) {
    throw new Error(`${file.name}: 확장자만 변경한 파일은 지원하지 않습니다. MP4 형식으로 저장해 주세요.`)
  }
  if (!file.size) throw new Error(`${file.name}: 비어 있는 영상 파일입니다.`)
  if (file.size > MAX_VIDEO_BYTES) throw new Error(`${file.name}: MP4 영상은 파일당 50MB까지 첨부할 수 있습니다.`)
  // browser-image-compression handles photos only. Preserve video bytes and ordering.
  onProgress(100)
  return file.type === 'video/mp4' ? file : new File([file], file.name, { type: 'video/mp4', lastModified: file.lastModified })
}
