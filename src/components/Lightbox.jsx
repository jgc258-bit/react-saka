import { useEffect } from 'react'

// Full-screen view of one photo. Click anywhere or press Esc to close.
export default function Lightbox({ photo, onClose }) {
  useEffect(() => {
    if (!photo) return
    const onKey = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [photo, onClose])

  if (!photo) return null
  return (
    <div
      className="fixed inset-0 z-[1300] bg-black/90 flex flex-col items-center justify-center p-4 cursor-zoom-out"
      onClick={onClose}
      role="dialog"
      aria-label="Enlarged photo"
    >
      <img src={photo.src} alt={photo.caption || ''} className="max-w-full max-h-[85vh] object-contain" />
      {photo.caption && (
        <p className="text-white/85 text-sm italic text-center mt-3 max-w-3xl">{photo.caption}</p>
      )}
      <button className="absolute top-4 right-5 text-white text-3xl leading-none" aria-label="Close">×</button>
    </div>
  )
}
