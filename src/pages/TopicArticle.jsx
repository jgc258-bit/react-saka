import { useEffect, useRef, useState } from 'react'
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

// Every photo in the write-up, in order: banner, photos in the text, then the Gallery photos.
function allPhotos(writeup) {
  const list = [...(writeup.hero || [])]
  for (const m of (writeup.body || '').matchAll(/!\[([^\]]*)\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g)) {
    list.push({ src: m[2], caption: m[1] })
  }
  list.push(...(writeup.gallery || []))
  const seen = new Set()
  return list.filter((p) => p.src && !seen.has(p.src) && seen.add(p.src))
}

// Contents list built from the subheadings on the page. Clicking one scrolls to it.
function useContents(ref, body) {
  const [items, setItems] = useState([])
  const [active, setActive] = useState(null)
  useEffect(() => {
    const root = ref.current
    if (!root) return
    // Subheadings, plus anything marked data-toc (the photo carousel), in page order.
    const hs = [...root.querySelectorAll('h2, h3, h4, h5, [data-toc]')].filter(
      (h) => h.dataset.toc || (!h.closest('section.footnotes, [data-footnotes]') && h.textContent.trim()),
    )
    hs.forEach((h, i) => {
      h.id = h.id || `section-${i + 1}`
      h.style.scrollMarginTop = '96px'
    })
    const level = (h) => (h.dataset.toc ? 0 : Number(h.tagName[1]))
    const top = Math.min(...hs.filter((h) => !h.dataset.toc).map(level))
    setItems(
      hs.map((h) => ({
        id: h.id,
        text: h.dataset.toc || h.textContent.trim().replace(/[.:]$/, ''),
        extra: !!h.dataset.toc, // e.g. Photos: listed without a number
        sub: !h.dataset.toc && level(h) > top,
      })),
    )
    const onScroll = () => {
      let cur = null
      for (const h of hs) if (h.getBoundingClientRect().top < 140) cur = h.id
      setActive(cur)
    }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [ref, body])
  return { items, active }
}

function ContentsList({ items, active, onPick }) {
  let n = 0
  return (
    <ol className="flex flex-col gap-1 text-sm">
      {items.map((it) => {
        if (!it.sub && !it.extra) n++
        const on = it.id === active
        return (
          <li key={it.id}>
            <a
              href={`#${it.id}`}
              onClick={(e) => {
                e.preventDefault()
                document.getElementById(it.id)?.scrollIntoView({ behavior: 'smooth' })
                onPick?.()
              }}
              className={`flex gap-2 py-1 pl-3 border-l-2 leading-snug transition-colors ${it.sub ? 'ml-5' : ''} ${
                on ? 'border-forest-600 text-forest-800 font-semibold' : 'border-transparent text-bark-500 hover:text-forest-700'
              }`}
            >
              {!it.sub && !it.extra && <span className="tabular-nums">{n}.</span>}
              <span>{it.text}</span>
            </a>
          </li>
        )
      })}
    </ol>
  )
}

// Also used for species pages: backTo/backLabel change the back link, subtitle goes under
// the author line, and after is shown at the bottom of the page.
export default function TopicArticle({ writeup, backTo = '/topics', backLabel = 'All Topics', subtitle = null, after = null }) {
  const hero = writeup.hero || []
  const banner = hero[0]
  const photos = allPhotos(writeup)
  const title = writeup.title || writeup.name
  const bodyRef = useRef(null)
  const { items, active } = useContents(bodyRef, writeup.body)

  const carousel = photos.length > 1 && (
    <section id="photos" data-toc="Photos" className="clear-both my-12 scroll-mt-24">
      <p className="text-forest-800 font-bold text-sm uppercase tracking-widest mb-4">Photos</p>
      <PhotoCarousel photos={photos} />
    </section>
  )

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
          <div className="relative">
            {/* A soft dark glow behind the title and author keeps them readable on any photo. */}
            {banner && <div aria-hidden className="absolute -inset-x-10 -inset-y-8 bg-black/35 blur-2xl rounded-[3rem]" />}
            <div className="relative">
              <Link
                to={backTo}
                className={`text-sm uppercase tracking-wider inline-flex items-center gap-1.5 mb-4 ${
                  banner ? 'text-white/90 [text-shadow:0_1px_4px_rgba(0,0,0,.6)]' : 'text-bark-400 hover:text-forest-700'
                }`}
              >
                <ArrowLeftIcon className="w-3.5 h-3.5" strokeWidth={2.5} />
                {backLabel}
              </Link>
              <h1
                className={`text-4xl sm:text-5xl font-bold leading-tight ${
                  banner ? 'text-white [text-shadow:0_2px_12px_rgba(0,0,0,.55)]' : 'text-forest-800'
                }`}
              >
                {title}
              </h1>
              {writeup.byline && (
                <p
                  className={`text-xl sm:text-2xl font-semibold mt-4 ${
                    banner ? 'text-white [text-shadow:0_1px_3px_rgba(0,0,0,.9),0_2px_14px_rgba(0,0,0,.7)]' : 'text-bark-600'
                  }`}
                >
                  {writeup.byline}
                </p>
              )}
              {subtitle && (
                <div className={`mt-2 text-base sm:text-lg ${banner ? 'text-white/90 [text-shadow:0_1px_4px_rgba(0,0,0,.8)]' : 'text-bark-500'}`}>
                  {subtitle}
                </div>
              )}
            </div>
          </div>
          {/* The cover photo's caption ("Figure 1. …") sits just under the faded banner. */}
          {banner?.caption && (
            <div className="mt-[14vh] text-right">
              <p className="inline-block max-w-md bg-white/85 rounded px-2.5 py-1 text-bark-600 text-xs italic leading-snug">
                {banner.caption}
              </p>
            </div>
          )}
          {writeup.intro && (
            <div className={`topic-intro border-l-4 border-forest-600 pl-5 italic text-bark-800 ${banner?.caption ? 'mt-6' : banner ? 'mt-[16vh]' : 'mt-8'}`}>
              <Markdown>{writeup.intro}</Markdown>
            </div>
          )}
        </div>
      </div>

      <div className="relative">
        {/* Contents in the left margin on wide screens. */}
        {items.length > 1 && (
          <aside className="hidden xl:block absolute left-0 top-0 h-full w-[calc((100%-48rem)/2)]">
            <nav className="sticky top-24 ml-auto mr-10 w-60 max-h-[calc(100vh-8rem)] overflow-y-auto" aria-label="Contents">
              <p className="text-forest-800 font-bold text-xs uppercase tracking-widest mb-3 pl-3">Contents</p>
              <ContentsList items={items} active={active} />
            </nav>
          </aside>
        )}

        <article className={`relative max-w-3xl mx-auto px-6 pb-16 ${banner && !writeup.intro ? 'pt-[16vh]' : 'pt-6'}`}>
          {/* On smaller screens the contents fold up at the top of the essay. */}
          {items.length > 1 && (
            <details className="xl:hidden mb-8 border border-sand-200 bg-sand-50 px-4 py-3">
              <summary className="cursor-pointer text-forest-800 font-bold text-xs uppercase tracking-widest">Contents</summary>
              <div className="mt-3">
                <ContentsList items={items} active={active} />
              </div>
            </details>
          )}
          <div ref={bodyRef}>
            <Markdown beforeNotes={carousel || null}>{writeup.body}</Markdown>
          </div>
        </article>
      </div>
      {after}
    </div>
  )
}
