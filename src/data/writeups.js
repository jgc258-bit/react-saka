import {
  TREE_WRITEUPS,
  SPECIES_WRITEUPS,
} from './writeups.generated.js'

export function getTreeWriteup(id) {
  const doc = TREE_WRITEUPS[id]
    if (!doc) return null
  return {
    body: doc.body || '',
    title: doc.title || null,
    byline: doc.byline || null,
    hero: doc.hero || [],
    figures: [],
    isMarkdown: true,
  }
}

export { SPECIES_WRITEUPS, }
