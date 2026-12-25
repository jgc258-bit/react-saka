import { createContext, useContext, useState } from 'react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import Lightbox from './Lightbox.jsx'

// What to show just above the Notes (see beforeNotes below).
const BeforeNotes = createContext(null)
function NotesSection(props) {
  const extra = useContext(BeforeNotes)
  const rest = { ...props }
  delete rest.node
  const isNotes = 'data-footnotes' in rest || /footnotes/.test(rest.className || '')
  return isNotes && extra ? <>{extra}<section {...rest} /></> : <section {...rest} />
}

// One photo with its caption. notes: footnote numbers that were in the caption.
function Figure({ src, alt, title, notes = null }) {
  const t = title || ''
  const group = t.includes('group')
  const cls = group
    ? 'flex-1 min-w-0'
    : t.includes('float-right')
      ? 'sm:float-right sm:w-2/5 sm:ml-6 mb-4'
      : t.includes('float-left')
        ? 'sm:float-left sm:w-2/5 sm:mr-6 mb-4'
        : 'my-6 max-w-lg mx-auto'
  return (
    <figure className={`${cls} border border-sand-200 bg-sand-50`}>
      <img
        src={src}
        alt={alt || ''}
        className={`w-full cursor-zoom-in bg-white ${group ? 'h-56 sm:h-64 object-cover' : 'max-h-[75vh] object-contain'}`}
      />
      {(alt || notes) && (
        <figcaption className="text-bark-400 text-xs italic text-center leading-snug px-3 py-2 border-t border-sand-200">
          {alt}
          {notes}
        </figcaption>
      )}
    </figure>
  )
}

const components = {
  section: NotesSection,
  // A paragraph that is just an image will render the figure directly.
  // Several photos together (a photo table in the Doc) sit side by side.
  p({ node, children }) {
    const kids = node?.children || []
    const imgs = kids.filter((c) => c.tagName === 'img')
    // One photo followed by note numbers (a footnote in its caption): the numbers go in the caption.
    const hasSups = kids.some((c) => c.tagName === 'sup')
    if (imgs.length === 1 && hasSups &&
      kids.every((c) => c.tagName === 'img' || c.tagName === 'sup' || (c.type === 'text' && !c.value.trim()))) {
      const list = Array.isArray(children) ? children : [children]
      const imgEl = list.find((k) => k?.props?.src)
      const notes = list.filter((k) => k?.type === 'sup' || k?.props?.node?.tagName === 'sup')
      if (imgEl) {
        const { src, alt, title } = imgEl.props
        return <Figure src={src} alt={alt} title={title} notes={notes} />
      }
    }
    const onlyImages = imgs.length > 0 &&
      kids.every((c) => c.tagName === 'img' || (c.type === 'text' && !c.value.trim()))
    if (onlyImages && imgs.length > 1) {
      return <div className="clear-both flex flex-col sm:flex-row gap-3 my-6">{children}</div>
    }
    if (onlyImages) return <>{children}</>
    return <p className="text-bark-600 text-lg leading-relaxed mb-5">{children}</p>
  },

  img: (props) => <Figure {...props} />,
  h1: ({ children }) => <h2 className="text-forest-800 font-bold text-2xl mt-8 mb-4">{children}</h2>,
  h2: ({ children }) => <h3 className="text-forest-800 font-bold text-xl mt-8 mb-3">{children}</h3>,
  h3: ({ children }) => <h4 className="text-forest-700 font-bold text-lg mt-6 mb-2">{children}</h4>,
  h4: ({ children }) => <h5 className="text-forest-700 font-semibold text-base mt-5 mb-2">{children}</h5>,
    a: (props) => {
    const { href = '', children } = props
    const rest = { ...props }
    delete rest.node
    delete rest.children
    // Footnote jumps (#…) stay on the page; other links open in a new tab.
    const internal = href.startsWith('#')
    return (
      <a
        {...rest}
        className="text-forest-600 hover:text-forest-800 underline"
        {...(internal ? {} : { target: '_blank', rel: 'noopener noreferrer' })}
      >
        {children}
      </a>
    )
  },
  ul: ({ children }) => <ul className="list-disc pl-6 mb-5 text-bark-600 text-lg leading-relaxed flex flex-col gap-1">{children}</ul>,
  ol: ({ children }) => <ol className="list-decimal pl-6 mb-5 text-bark-600 text-lg leading-relaxed flex flex-col gap-1">{children}</ol>,
  blockquote: ({ children }) => (
    <blockquote className="border-l-4 border-sand-300 pl-4 italic text-bark-500 my-5">{children}</blockquote>
  ),
}

// beforeNotes (optional): something to show just above the Notes at the end,
// or at the very end if there are no notes. Used for the topic photo carousel.
export default function Markdown({ children, beforeNotes = null }) {
  const [zoom, setZoom] = useState(null)
  if (!children) return null
  const hasNotes = /^\[\^[^\]]+\]:/m.test(children)
  // Clicking a photo opens it full screen.
  const onClick = (e) => {
    const img = e.target.closest?.('figure img')
    if (img) setZoom({ src: img.getAttribute('src'), caption: img.getAttribute('alt') })
  }
  return (
    <div className="saka-markdown" onClick={onClick}>
      <BeforeNotes.Provider value={hasNotes ? beforeNotes : null}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        remarkRehypeOptions={{ footnoteLabel: 'Notes' }}
        components={components}
      >
        {children}
      </ReactMarkdown>
      </BeforeNotes.Provider>
      <div className="clear-both" />
      {beforeNotes && !hasNotes && beforeNotes}
      <Lightbox photo={zoom} onClose={() => setZoom(null)} />
    </div>
  )
}
