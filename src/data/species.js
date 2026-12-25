import { allTrees } from './trees.js'
import * as W from './writeups.generated.js'

const SPECIES_WRITEUPS = W.SPECIES_WRITEUPS || {}
const SPECIES_SLUGS = W.SPECIES_SLUGS || {}
// Other spellings from the Species tab's "other names" column, e.g. Kepah → Kepuh.
// Names are matched without caring about capital letters.
const lower = (s) => String(s || '').trim().toLowerCase()
const ALIASES = Object.fromEntries(Object.entries(W.SPECIES_ALIASES || {}).map(([k, v]) => [lower(k), v]))
const SLUGS = Object.fromEntries(Object.entries(SPECIES_SLUGS).map(([k, v]) => [lower(k), v]))

// The first photo in a species write-up: cover, then photos in the text, then the Gallery.
function firstDocPhoto(w) {
  if (!w) return null
  return w.hero?.[0]?.src ||
    (w.body || '').match(/!\[[^\]]*\]\(([^)\s]+)/)?.[1] ||
    w.gallery?.[0]?.src ||
    null
}

function slugify(s) {
  return s
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
}

function deriveScientific(trees) {
  const counts = {}
  trees.forEach((t) => {
    const s = (t.species || '').trim()
    if (s) counts[s] = (counts[s] || 0) + 1
  })
  const entries = Object.entries(counts)
  if (entries.length === 0) return null
  entries.sort((a, b) => b[1] - a[1] || b[0].length - a[0].length)
  return entries[0][0]
}

function buildSpecies() {
  const groups = new Map()
  for (const tree of allTrees) {
    const own = (tree.vernacular || '').trim()
    if (!own) continue
    const name = ALIASES[lower(own)] || own
    if (!groups.has(name)) groups.set(name, [])
    groups.get(name).push(tree)
  }

  const list = []
  for (const [name, trees] of groups) {
    const slug = SLUGS[lower(name)] || slugify(name)
    if (!slug) continue
    const writeup = SPECIES_WRITEUPS[slug] || null
    const docBody = writeup?.body || null
    // Card photo: a tree photo from Drive, or else the first photo in the write-up.
    const heroFromTree = trees.find((t) => t.image)?.image || firstDocPhoto(writeup)
    list.push({
      slug,
      name,
      scientific: deriveScientific(trees),
      image: heroFromTree,
      body: docBody,
      isMarkdown: Boolean(docBody),
      figures: [],
      hasWriteup: Boolean(docBody),
      writeup, // title, byline, intro, hero, gallery and body from the species Doc
      trees,
      treeCount: trees.length,
    })
  }

  // Write-ups whose species has no trees in Sheet1 yet (e.g. Coconut Palm) still get a page.
  const done = new Set(list.map((s) => s.slug))
  for (const [name, slug] of Object.entries(SPECIES_SLUGS)) {
    const writeup = SPECIES_WRITEUPS[slug]
    if (!writeup?.body || done.has(slug)) continue
    done.add(slug)
    // Scientific name from a Doc title like "Coconut Palm, Cocos nucifera"
    const sci = (writeup.title || '').split(',').slice(1).join(',').trim() || null
    list.push({
      slug,
      name,
      scientific: sci,
      image: firstDocPhoto(writeup),
      body: writeup.body,
      isMarkdown: true,
      figures: [],
      hasWriteup: true,
      writeup,
      trees: [],
      treeCount: 0,
    })
  }

  list.sort(
    (a, b) =>
      Number(b.hasWriteup) - Number(a.hasWriteup) ||
      b.treeCount - a.treeCount ||
      a.name.localeCompare(b.name),
  )
  return list
}

export const species = buildSpecies()

export function getSpeciesBySlug(slug) {
  return species.find((s) => s.slug === slug) ?? null
}
