import { Link } from 'react-router-dom'
import { topics as placeholderTopics } from '../data/topics.js'
import { topicWriteupList } from '../data/writeups.js'

// Markdown to plain text, for the hover preview.
const plainText = (md = '') =>
  md
    .replace(/\[\^[^\]]+\]/g, '')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/[_*`#>]/g, '')
    .replace(/\s+/g, ' ')
    .trim()

// Topics from the Sheet's "Topics" tab; the old placeholders only show until there are some.
const topics = topicWriteupList.length
  ? topicWriteupList.map((w) => ({
      id: w.id,
      slug: w.id,
      title: w.name,
      fullTitle: w.title || w.name,
      byline: w.byline || '',
      // The hover preview shows the abstract; topics without one show the intro instead.
      preview: w.abstract || plainText(w.intro),
      bannerImage: w.hero?.[0]?.src || w.gallery?.[0]?.src || '',
      color: '#1e3d02',
    }))
  : placeholderTopics

const PLACEHOLDER = '/saka-logo.svg'

export default function Topics() {
  return (
    <div className="min-h-screen font-sans bg-white">
      <div className="pt-28 pb-8 px-8 max-w-5xl">
        <h1 className="text-3xl font-bold text-bark-900 mb-3">Topics</h1>
      </div>

      <div className="px-8 pb-40">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-1">
          {topics.map((topic) => (
            <div key={topic.id} className="group relative hover:z-30">
              <Link
                to={`/topics/${topic.slug}`}
                className="relative overflow-hidden block"
                style={{ aspectRatio: '4/3', backgroundColor: topic.color }}
              >
                {topic.bannerImage ? (
                  <img
                    src={topic.bannerImage}
                    alt={topic.title}
                    onError={(e) => {
                      e.currentTarget.src = PLACEHOLDER
                      e.currentTarget.className = 'absolute inset-0 m-auto w-1/3 opacity-30'
                    }}
                    className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                ) : (
                  <img src={PLACEHOLDER} alt="" className="absolute inset-0 m-auto w-1/3 opacity-30" />
                )}
                <div className="absolute inset-x-0 bottom-0 bg-black/70 px-5 py-4">
                  <p className="text-white font-semibold text-xl leading-snug">{topic.title}</p>
                </div>
              </Link>

              {/* Preview card on mouse hover (computers only), like Wikipedia's link previews. */}
              {topic.preview && (
                <Link
                  to={`/topics/${topic.slug}`}
                  className="hidden [@media(hover:hover)]:block absolute left-1/2 top-[calc(100%-1.5rem)] -translate-x-1/2 w-[min(26rem,92vw)]
                    invisible opacity-0 translate-y-1 group-hover:visible group-hover:opacity-100 group-hover:translate-y-0
                    transition-all duration-200 group-hover:delay-300 bg-white shadow-2xl ring-1 ring-black/10 p-5 text-left"
                >
                  <span aria-hidden className="absolute -top-2 left-1/2 -translate-x-1/2 w-4 h-4 rotate-45 bg-white ring-1 ring-black/10 [clip-path:polygon(0_0,100%_0,0_100%)]" />
                  <p className="text-forest-800 font-bold text-base leading-snug">{topic.fullTitle}</p>
                  {topic.byline && <p className="text-bark-500 text-sm mt-1">{topic.byline}</p>}
                  <p className="text-bark-700 text-sm leading-relaxed mt-3 line-clamp-[8]">{topic.preview}</p>
                  <p className="text-forest-600 text-sm font-semibold mt-3">Read more →</p>
                </Link>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
