import * as generated from './writeups.generated.js'

const { TREE_WRITEUPS = {}, SPECIES_WRITEUPS = {} } = generated
// Topic write-ups from the "Topics" tab, in the order of the Sheet.
export const TOPIC_WRITEUPS = generated.TOPIC_WRITEUPS || {}
export const topicWriteupList = Object.entries(TOPIC_WRITEUPS).map(([id, w]) => ({ id, ...w }))

export function getTopicWriteup(id) {
  const w = TOPIC_WRITEUPS[id]
  return w ? { id, ...w } : null
}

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
