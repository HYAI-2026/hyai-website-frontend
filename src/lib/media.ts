export const isVideoUrl = (url: string) => /\.(mp4|webm|ogg)([?#]|$)/i.test(url)
export const isPdfUrl = (url: string) => /\.pdf([?#]|$)/i.test(url)
export const imageThumbnail = (images: string[], cover = '') =>
  [cover, ...images].find(url => url && !isVideoUrl(url) && !isPdfUrl(url)) || ''
