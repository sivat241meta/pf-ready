/** Longest side we send to the on-device model. */
export const MAX_SIDE = 1600

export function targetSize(w: number, h: number, max = MAX_SIDE): { w: number; h: number } {
  const s = Math.min(1, max / Math.max(w, h))
  return { w: Math.round(w * s), h: Math.round(h * s) }
}

/** Any image (file or URL) -> JPEG base64 + object URL for preview. Runs entirely in the browser. */
export async function toJpeg(src: Blob): Promise<{ mimeType: 'image/jpeg'; base64: string; previewUrl: string }> {
  const bmp = await createImageBitmap(src)
  const { w, h } = targetSize(bmp.width, bmp.height)
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = '#fff'
  ctx.fillRect(0, 0, w, h)
  ctx.drawImage(bmp, 0, 0, w, h)
  const blob: Blob = await new Promise((r) => canvas.toBlob((b) => r(b!), 'image/jpeg', 0.9))
  const buf = new Uint8Array(await blob.arrayBuffer())
  let bin = ''
  for (let i = 0; i < buf.length; i += 0x8000) bin += String.fromCharCode(...buf.subarray(i, i + 0x8000))
  return { mimeType: 'image/jpeg', base64: btoa(bin), previewUrl: URL.createObjectURL(blob) }
}
