import { Link } from 'react-router-dom'
import { topics as placeholderTopics } from '../data/topics.js'
import { topicWriteupList } from '../data/writeups.js'

// Topics from the Sheet's "Topics" tab; the old placeholders only show until there are some.
const topics = topicWriteupList.length
  ? topicWriteupList.map((w) => ({
      id: w.id,
      slug: w.id,
      title: w.name,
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

      <div className="px-8 pb-16">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-1">
          {topics.map((topic) => (
            <Link
              key={topic.id}
              to={`/topics/${topic.slug}`}
              className="group relative overflow-hidden block"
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
          ))}
        </div>
      </div>
    </div>
  )
}
