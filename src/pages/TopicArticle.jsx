import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeftIcon, ArrowRightIcon } from '@heroicons/react/24/outline'
import Markdown from '../components/Markdown.jsx'
import Lightbox from '../components/Lightbox.jsx'

// Photos one at a time, with arrows and dots underneath. Click a photo to enlarge it.
function PhotoCarousel({ photos }) {
  const [idx, setIdx] = useState(0)
  const [zoom, setZoom] = useState(null)
  const n = photos.length
  const photo = photos[idx]
  return (
    <div>
      <div className="relative overflow-hidden bg-forest-950 aspect-[16/10]">
        <img
          src={photo.src}
          alt={photo.caption || ''}
          onClick={() => setZoom(photo)}
          className="absolute inset-0 w-full h-full cursor-zoom-in object-contain"
        />
        {photo.caption && (
          <p className="absolute bottom-3 right-3 max-w-[80%] bg-black/65 text-white text-xs sm:text-sm italic px-3 py-1.5">
            {photo.caption}
          </p>
        )}
      </div>
      {n > 1 && (
        <div className="flex items-center justify-between mt-2">
          <button
            onClick={() => setIdx((idx - 1 + n) % n)}
            className="w-12 h-10 bg-sand-100 hover:bg-sand-200 flex items-center justify-center"
            aria-label="Previous photo"
          >
            <ArrowLeftIcon className="w-5 h-5" strokeWidth={2} />
          </button>
          <div className="flex gap-2">
            {photos.map((_, i) => (
              <button
                key={i}
                onClick={() => setIdx(i)}
                aria-label={`Photo ${i + 1}`}
                className={`w-2.5 h-2.5 rounded-full ${i === idx ? 'bg-forest-600' : 'bg-bark-800'}`}
              />
            ))}
          </div>
          <button
            onClick={() => setIdx((idx + 1) % n)}
            className="w-12 h-10 bg-sand-100 hover:bg-sand-200 flex items-center justify-center"
            aria-label="Next photo"
          >
            <ArrowRightIcon className="w-5 h-5" strokeWidth={2} />
          </button>
        </div>
      )}
      <Lightbox photo={zoom} onClose={() => setZoom(null)} />
    </div>
  )
}

// The banner photo fills the first screen, then fades into the white page so it
// stays faintly visible behind the italic intro.
const FADE =
  'linear-gradient(to bottom, rgba(0,0,0,0.05) 0%, rgba(0,0,0,0.35) 38%, rgba(255,255,255,0.7) 58%, rgba(255,255,255,0.93) 75%, #fff 92%)'

export default function TopicArticle({ writeup }) {
  const hero = writeup.hero || []
  const banner = hero[0]
  // Any extra photos placed under the author line join the carousel at the bottom.
  const gallery = [...hero.slice(1), ...(writeup.gallery || [])]
  const title = writeup.title || writeup.name

  return (
    <div className="min-h-screen bg-white font-sans pt-16">
      <div className="relative">
        {banner && (
          <div className="absolute inset-x-0 top-0 h-[120vh] overflow-hidden">
            <img src={banner.src} alt={banner.caption || ''} className="w-full h-full object-cover" />
            <div className="absolute inset-0" style={{ background: FADE }} />
          </div>
        )}
        <div className={`relative max-w-3xl mx-auto px-6 ${banner ? 'pt-[34vh]' : 'pt-10'}`}>
          <Link
            to="/topics"
            className={`text-sm uppercase tracking-wider inline-flex items-center gap-1.5 mb-4 ${
              banner ? 'text-white/90 [text-shadow:0_1px_4px_rgba(0,0,0,.6)]' : 'text-bark-400 hover:text-forest-700'
            }`}
          >
            <ArrowLeftIcon className="w-3.5 h-3.5" strokeWidth={2.5} />
            All Topics
          </Link>
          <h1
            className={`text-4xl sm:text-5xl font-bold leading-tight ${
              banner ? 'text-white [text-shadow:0_2px_12px_rgba(0,0,0,.55)]' : 'text-forest-800'
            }`}
          >
            {title}
          </h1>
          {writeup.byline && (
            <p className={`text-lg mt-3 ${banner ? 'text-white [text-shadow:0_1px_6px_rgba(0,0,0,.6)]' : 'text-bark-500'}`}>
              {writeup.byline}
            </p>
          )}
          {writeup.intro && (
            <div className={`topic-intro border-l-4 border-forest-600 pl-5 italic text-bark-800 ${banner ? 'mt-[16vh]' : 'mt-8'}`}>
              <Markdown>{writeup.intro}</Markdown>
            </div>
          )}
        </div>
      </div>

      <article className={`relative max-w-3xl mx-auto px-6 pb-16 ${banner && !writeup.intro ? 'pt-[16vh]' : 'pt-6'}`}>
        <Markdown>{writeup.body}</Markdown>
      </article>

      {gallery.length > 0 && (
        <section className="bg-sand-50 border-t border-sand-200">
          <div className="max-w-5xl mx-auto px-6 py-12">
            <h2 className="text-forest-800 font-bold text-sm uppercase tracking-widest mb-5">More Photos</h2>
            <PhotoCarousel photos={gallery} />
          </div>
        </section>
      )}
    </div>
  )
}
