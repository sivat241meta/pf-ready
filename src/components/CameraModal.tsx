import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { CameraIcon, CrossIcon, LockIcon, SwitchCameraIcon } from './ui'

/**
 * In-app camera for a document photo: live preview with a card-shaped guide, capture to a JPEG blob.
 * Frames never leave the device; the captured photo goes straight to the on-device reader.
 */
export function CameraModal({ open, title, onClose, onCapture }: { open: boolean; title: string; onClose: () => void; onCapture: (b: Blob) => void }) {
  const video = useRef<HTMLVideoElement>(null)
  const stream = useRef<MediaStream | null>(null)
  const [facing, setFacing] = useState<'environment' | 'user'>('environment')
  const [error, setError] = useState('')
  const [ready, setReady] = useState(false)

  useEffect(() => {
    if (!open) return
    let cancelled = false
    setError('')
    setReady(false)
    ;(async () => {
      try {
        if (!navigator.mediaDevices?.getUserMedia) throw Object.assign(new Error('no camera API'), { name: 'NotFoundError' })
        const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: facing, width: { ideal: 1920 }, height: { ideal: 1080 } }, audio: false })
        if (cancelled) return s.getTracks().forEach((t) => t.stop())
        stream.current = s
        if (video.current) {
          video.current.srcObject = s
          await video.current.play()
          setReady(true)
        }
      } catch (e) {
        const name = (e as { name?: string }).name
        setError(
          name === 'NotAllowedError'
            ? 'Camera access is blocked. Allow the camera for this site in the address bar, or upload a photo instead.'
            : name === 'NotFoundError' || name === 'OverconstrainedError'
              ? 'No camera found on this device. Upload a photo instead.'
              : 'The camera could not start. Upload a photo instead.',
        )
      }
    })()
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    addEventListener('keydown', onKey)
    return () => {
      cancelled = true
      removeEventListener('keydown', onKey)
      stream.current?.getTracks().forEach((t) => t.stop())
      stream.current = null
    }
  }, [open, facing, onClose])

  if (!open) return null

  function capture() {
    const v = video.current
    if (!v || !v.videoWidth) return
    const c = document.createElement('canvas')
    c.width = v.videoWidth
    c.height = v.videoHeight
    c.getContext('2d')!.drawImage(v, 0, 0)
    c.toBlob(
      (b) => {
        if (b) onCapture(b)
        onClose()
      },
      'image/jpeg',
      0.92,
    )
  }

  // Portal to <body>: the card's animation (transform) would otherwise trap this fixed layer inside the card.
  return createPortal(
    <div className="fixed inset-0 z-[60] flex flex-col bg-zinc-950 text-white" role="dialog" aria-modal="true" aria-label={`Take a photo of your ${title}`}>
      <div className="flex items-center justify-between px-4 pb-3 pt-[max(14px,env(safe-area-inset-top))]">
        <div>
          <div className="text-sm font-bold">Photo of your {title}</div>
          <div className="flex items-center gap-1 text-[11px] text-emerald-300">
            <span className="size-3">
              <LockIcon />
            </span>
            Stays on this device · read by Gemini Nano
          </div>
        </div>
        <button onClick={onClose} aria-label="Close camera" className="flex size-9 items-center justify-center rounded-lg bg-white/10 p-2 hover:bg-white/20">
          <CrossIcon />
        </button>
      </div>

      <div className="relative min-h-0 flex-1 overflow-hidden">
        <video ref={video} playsInline muted className="size-full object-cover" />
        {/* card guide */}
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center p-6">
          <div className="relative aspect-[1.586] w-full max-w-[640px] rounded-2xl shadow-[0_0_0_9999px_rgba(0,0,0,.45)] ring-2 ring-white/80">
            {['left-0 top-0 border-l-4 border-t-4 rounded-tl-2xl', 'right-0 top-0 border-r-4 border-t-4 rounded-tr-2xl', 'left-0 bottom-0 border-l-4 border-b-4 rounded-bl-2xl', 'right-0 bottom-0 border-r-4 border-b-4 rounded-br-2xl'].map((c) => (
              <span key={c} className={`absolute size-8 border-emerald-400 ${c}`} />
            ))}
            <span className="absolute -bottom-9 left-0 right-0 text-center text-[13px] font-semibold text-white/90">Fit the document inside the frame, in good light</span>
          </div>
        </div>
        {!ready && !error && <div className="absolute inset-0 flex items-center justify-center text-sm text-white/70">Starting the camera…</div>}
        {error && (
          <div className="absolute inset-0 flex items-center justify-center p-6">
            <div className="max-w-sm rounded-xl bg-white p-5 text-center text-zinc-800">
              <div className="mx-auto flex size-10 items-center justify-center rounded-lg bg-amber-100 p-2 text-amber-700">
                <CameraIcon />
              </div>
              <p className="mt-3 text-sm">{error}</p>
              <button onClick={onClose} className="mt-4 rounded-lg bg-zinc-900 px-4 py-2 text-sm font-semibold text-white">
                OK
              </button>
            </div>
          </div>
        )}
      </div>

      <div className="flex items-center justify-around px-6 pb-[max(20px,env(safe-area-inset-bottom))] pt-4">
        <button onClick={onClose} className="w-20 rounded-lg px-3 py-2 text-sm font-semibold text-white/80 hover:bg-white/10">
          Cancel
        </button>
        <button onClick={capture} disabled={!ready} aria-label="Take photo" className="flex size-[72px] items-center justify-center rounded-full bg-white ring-4 ring-white/30 transition active:scale-95 disabled:opacity-40">
          <span className="size-[60px] rounded-full ring-2 ring-zinc-900" />
        </button>
        <button onClick={() => setFacing((f) => (f === 'environment' ? 'user' : 'environment'))} aria-label="Switch camera" className="flex w-20 items-center justify-center rounded-lg px-3 py-2 hover:bg-white/10">
          <span className="size-6">
            <SwitchCameraIcon />
          </span>
        </button>
      </div>
    </div>,
    document.body,
  )
}
