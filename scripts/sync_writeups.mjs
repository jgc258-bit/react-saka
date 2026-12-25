// AUTO-SYNC write-ups (standalone)
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { google } from 'googleapis'
import sharp from 'sharp'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const APP = path.join(__dirname, '..')

const KEY =
  process.env.GOOGLE_APPLICATION_CREDENTIALS ||
  path.join(APP, '..', 'keys', 'sacred-canopy-505117-fa064c556d60.json')
const SHEET_ID = '1w-BNQ2QL8kDA5YDB-lcgRV_a5qzU0N97aONyR7-wi9s'

const OUT_JS = path.join(APP, 'src', 'data', 'writeups.generated.js')
const IMG_ROOT = path.join(APP, 'public', 'images', 'writeups')
const IMG_URL_BASE = '/images/writeups'

const auth = new google.auth.GoogleAuth({
  ...(process.env.GOOGLE_SERVICE_ACCOUNT_JSON
    ? { credentials: JSON.parse(process.env.GOOGLE_SERVICE_ACCOUNT_JSON) }
    : { keyFile: KEY }),
  scopes: [
    'https://www.googleapis.com/auth/spreadsheets.readonly',
    'https://www.googleapis.com/auth/documents.readonly',
    'https://www.googleapis.com/auth/drive.readonly',
  ],
})
const sheets = google.sheets({ version: 'v4', auth })
const docs = google.docs({ version: 'v1', auth })

const MAX_DIM = 1400
const JPEG_QUALITY = 80

async function optimizeImage(file) {
  const tmp = file + '.tmp'
  const pipeline = sharp(file).rotate().resize({
    width: MAX_DIM,
    height: MAX_DIM,
    fit: 'inside',
    withoutEnlargement: true,
  })
  const encoded = /\.png$/i.test(file)
    ? pipeline.png()
    : pipeline.jpeg({ quality: JPEG_QUALITY })
  await encoded.toFile(tmp)
  fs.renameSync(tmp, file)
}

// ---- Sheet reading ----
async function readTab(range) {
  try {
    const res = await sheets.spreadsheets.values.get({ spreadsheetId: SHEET_ID, range })
    const rows = res.data.values || []
    if (rows.length < 1) return []
    const [header, ...rest] = rows
    return rest
      .filter((r) => r.some((c) => String(c ?? '').trim()))
      .map((r) => Object.fromEntries(header.map((h, i) => [String(h).trim(), r[i] ?? ''])))
  } catch {
    console.warn(`   (tab "${range}" not found — skipping)`)
    return []
  }
}

const docIdFromUrl = (url) => {
  const m = String(url || '').match(/\/d\/([-\w]{25,})/) || String(url || '').match(/[-\w]{25,}/)
  return m ? (m[1] || m[0]) : null
}

function isPlaceholderGray(ts) {
  const c = ts?.foregroundColor?.color?.rgbColor
  if (!c) return false
  const near = (v) => v != null && v > 0.4 && v < 0.55
  return near(c.red) && near(c.green) && near(c.blue) &&
    Math.abs(c.red - c.green) < 0.06 && Math.abs(c.green - c.blue) < 0.06
}

// Superscript numbers typed into the text (hand-made footnote numbers) → ¹²³
const SUPER = { 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹', ',': '˒', '-': '⁻' }

function styleRun(text, ts) {
  // Spaces stay outside the * marks, or the italics/bold don't show on the site
  // (e.g. "_litsusu, _a" used to show the underscores).
  const m = text.match(/^(\s*)([\s\S]*?)(\s*)$/)
  const [, lead, core, trail] = m
  if (!core) return text
  let t = core
  if (ts.baselineOffset === 'SUPERSCRIPT' && /^[\d,\s-]+$/.test(t)) {
    t = [...t].map((ch) => SUPER[ch] ?? ch).join('')
  }
  if (ts.bold && ts.italic) t = `***${t}***`
  else if (ts.bold) t = `**${t}**`
  else if (ts.italic) t = `*${t}*`
  const url = ts.link?.url
  if (url) t = `[${t}](${url})`
  return lead + t + trail
}

// Google Docs footnotes → Markdown footnotes ("[^id]" in the text, "[^id]: note" at the end).
// The website numbers them, links each number to its note, and links each note back.
const footnoteLabel = (id) => 'n' + String(id).replace(/[^A-Za-z0-9]/g, '')

function footnotesToMarkdown(doc) {
  const out = []
  for (const [id, fn] of Object.entries(doc.footnotes || {})) {
    let md = ''
    for (const el of fn.content || []) {
      for (const pe of el.paragraph?.elements || []) {
        const clean = (pe.textRun?.content || '').replace(/\n/g, ' ')
        if (clean.trim()) md += styleRun(clean, pe.textRun.textStyle || {})
        else md += clean
      }
    }
    md = md.replace(/\s+/g, ' ').trim()
    if (md) out.push(`[^${footnoteLabel(id)}]: ${md}`)
  }
  return out.join('\n')
}

const HEADING_PREFIX = {
  HEADING_1: '# ', HEADING_2: '## ', HEADING_3: '### ',
  HEADING_4: '#### ', HEADING_5: '##### ', HEADING_6: '###### ',
  TITLE: '# ', SUBTITLE: '## ',
}

// A wrapped image's float side, from its horizontal offset vs. the page content width.
function floatSide(doc, po) {
  const ds = doc.documentStyle || {}
  const contentW =
    (ds.pageSize?.width?.magnitude || 612) -
    (ds.marginLeft?.magnitude || 72) -
    (ds.marginRight?.magnitude || 72)
  const pos = po.positionedObjectProperties?.positioning || {}
  const left = pos.leftOffset?.magnitude || 0
  const w = po.positionedObjectProperties?.embeddedObject?.size?.width?.magnitude || 0
  return left + w / 2 >= contentW / 2 ? 'right' : 'left'
}

// One table cell has its image + caption (side-by-side display).
function cellImageAndCaption(cell, inlineObjects) {
  let uri = null
  let italicCaption = ''
  let anyText = ''
  for (const ce of cell.content || []) {
    const para = ce.paragraph
    if (!para) continue
    let text = ''
    let allItalic = true
    let had = false
    for (const pe of para.elements || []) {
      if (pe.inlineObjectElement) {
        const io = inlineObjects[pe.inlineObjectElement.inlineObjectId]
        const u = io?.inlineObjectProperties?.embeddedObject?.imageProperties?.contentUri
        if (u) uri = u
      } else if (pe.textRun) {
        const c = (pe.textRun.content || '').replace(/\n/g, '')
        if (!c) continue
        had = true
        if (!pe.textRun.textStyle?.italic) allItalic = false
        text += c
      }
    }
    if (had) {
      if (allItalic && !italicCaption) italicCaption = text.trim()
      if (!anyText) anyText = text.trim()
    }
  }
  return { uri, caption: italicCaption || anyText }
}

function docToBlocks(doc) {
  const content = doc.body?.content || []
  const inlineObjects = doc.inlineObjects || {}
  const positioned = doc.positionedObjects || {}
  const blocks = []
  for (const el of content) {
    // Setup a table of images → 
    if (el.table) {
      for (const row of el.table.tableRows || []) {
        for (const cell of row.tableCells || []) {
          const { uri, caption } = cellImageAndCaption(cell, inlineObjects)
          if (uri) blocks.push({ type: 'image', uri, group: true, caption })
        }
      }
      continue
    }
    const p = el.paragraph
    if (!p) continue
    for (const poId of p.positionedObjectIds || []) {
      const po = positioned[poId]
      const uri = po?.positionedObjectProperties?.embeddedObject?.imageProperties?.contentUri
      if (!uri) continue
      const layout = po.positionedObjectProperties?.positioning?.layout
      const floatable = layout === 'WRAP_TEXT' || layout === 'BREAK_LEFT' || layout === 'BREAK_RIGHT'
      blocks.push({ type: 'image', uri, float: floatable ? floatSide(doc, po) : null })
    }
    const named = p.paragraphStyle?.namedStyleType || 'NORMAL_TEXT'
    let md = ''
    let plain = ''
    let hadText = false
    let allItalic = true
    let imageUri = null
    const notes = []

    for (const pe of p.elements || []) {
      if (pe.textRun) {
        const ts = pe.textRun.textStyle || {}
        if (isPlaceholderGray(ts)) continue // skip starter-template hint text
        const clean = (pe.textRun.content || '').replace(/\n/g, '')
        if (!clean) continue
        hadText = true
        if (!ts.italic && clean.trim()) allItalic = false // a plain space doesn't count
        md += styleRun(clean, ts)
        plain += clean
        } else if (pe.footnoteReference) {
        md += `[^${footnoteLabel(pe.footnoteReference.footnoteId)}]`
        notes.push(footnoteLabel(pe.footnoteReference.footnoteId))
        } else if (pe.inlineObjectElement) {
        const io = inlineObjects[pe.inlineObjectElement.inlineObjectId]
        const uri = io?.inlineObjectProperties?.embeddedObject?.imageProperties?.contentUri
        if (uri) imageUri = uri
      }
    }

    if (imageUri) {
      blocks.push({ type: 'image', uri: imageUri })
      continue
    }
    if (!hadText) continue
    if (named === 'TITLE' || named === 'SUBTITLE') {
      blocks.push({ type: named === 'TITLE' ? 'docTitle' : 'docSubtitle', plain: plain.trim() })
      continue
    }
    const trimmed = plain.trim()
    if (!trimmed && !notes.length) continue // a line of only spaces or tabs
    blocks.push({
      type: 'para',
      md,
      plain: trimmed,
      heading: HEADING_PREFIX[named] || null,
      italicOnly: allItalic,
      bullet: !!p.bullet,
      notes,
      isMarker: /^\[\[\s*INSERT IMAGE/i.test(trimmed),
    })
  }
  return blocks
}

// A Doc counts as written only if it has real content
function hasRealContent(blocks) {
  return blocks.some(
    (b) =>
      b.type === 'image' ||
      (b.type === 'para' && !b.heading && !b.italicOnly && !b.isMarker && b.plain),
  )
}

async function downloadFigure(uri, kind, slug, n) {
  const res = await fetch(uri)
  if (!res.ok) throw new Error(`figure fetch ${res.status}`)
  const buf = Buffer.from(await res.arrayBuffer())
  const ct = res.headers.get('content-type') || ''
  let opaque = false
  if (ct.includes('png')) {
    try { opaque = (await sharp(buf).stats()).isOpaque } catch { opaque = false }
  }
  const ext = ct.includes('png') ? (opaque ? 'jpg' : 'png')
    : ct.includes('gif') ? 'gif'
    : ct.includes('webp') ? 'webp'
    : 'jpg'
  const dir = path.join(IMG_ROOT, kind, slug)
  fs.mkdirSync(dir, { recursive: true })
  const name = `fig-${String(n).padStart(2, '0')}.${ext}`
  const dest = path.join(dir, name)
  fs.writeFileSync(dest, buf)
  await optimizeImage(dest)
  return `${IMG_URL_BASE}/${kind}/${slug}/${name}`
}

const AUTO_NUM = '\uE907'

// A line starting "Figure" (or "Fig. 2", or the typo "Figire") counts as a caption even if
// it isn't all italic. A plain "Fig trees…" sentence does not.
const isCaptionText = (t) => /^\s*(fig(ure|ire)\b|fig\.\s*\d)/i.test(t || '')

async function blocksToMarkdown(blocks, kind, slug, name = '') {
  // Title/Subtitle-styled lines (e.g. the tree ID) are only used on topic pages.
  if (kind !== 'topics' && kind !== 'species') blocks = blocks.filter((b) => b.type !== 'docTitle' && b.type !== 'docSubtitle')

  // Tree page header: heading → byline → image table, at the top of the Doc.
  let title = null
  let byline = null
  let intro = ''
  let abstract = ''
  if (kind === 'trees') {
    let i = 0
    if (blocks[i]?.type === 'para' && blocks[i].heading) {
      title = blocks[i].plain
      blocks[i].consumed = true
      i++
    }
    if (title && blocks[i]?.type === 'para' && !blocks[i].heading &&
        blocks[i + 1]?.type === 'image' && blocks[i + 1].group) {
      byline = blocks[i].plain
      blocks[i].consumed = true
      i++
    }
    while (blocks[i]?.type === 'image' && blocks[i].group) {
      blocks[i].hero = true
      i++
    }
  }

  // Topic page header: title → author → (banner photo) → italic intro → ***
  if (kind === 'topics' || kind === 'species') {
    let i = 0
    const isPara = (b) => b?.type === 'para'
    // A title split over several lines in the Doc is joined back into one.
    const titleParts = []
    while (blocks[i]?.type === 'docTitle') {
      titleParts.push(blocks[i].plain)
      blocks[i].consumed = true
      i++
    }
    // Species Docs often start with a normal-text line like "Bintawas, Wrightia pubescens".
    const startsWithName = (b) => kind === 'species' && name && isPara(b) && !b.italicOnly &&
      b.plain.length <= 120 && b.plain.toLowerCase().startsWith(name.toLowerCase().split(/[\s/(]/)[0])
    // ...or a short first line (no full stop) with a short name line under it, e.g.
    // "Pule, Alstonia scholaris" / "Dylan Carson".
    const shortLine = (b, max) => isPara(b) && !b.italicOnly && !b.heading && b.plain.length <= max && !/[.!?]$/.test(b.plain)
    const titleThenAuthor = kind === 'species' && shortLine(blocks[i], 120) && shortLine(blocks[i + 1], 80)
    if (!titleParts.length && isPara(blocks[i]) && (blocks[i].heading || startsWithName(blocks[i]) || titleThenAuthor)) {
      titleParts.push(blocks[i].plain)
      blocks[i].consumed = true
      i++
    }
    if (titleParts.length) title = titleParts.join(' ').replace(/\s+/g, ' ').trim()
    // Author line: Subtitle style, or a short line (normal or heading style) right under the title.
    if (blocks[i]?.type === 'docSubtitle' ||
        (title && isPara(blocks[i]) && !blocks[i].italicOnly && blocks[i].plain.length <= (blocks[i].heading ? 80 : 150))) {
      byline = blocks[i].plain
      blocks[i].consumed = true
      i++
    }
    let lastHero = null
    while (blocks[i]?.type === 'image') {
      blocks[i].hero = true
      lastHero = blocks[i]
      i++
    }
    if (lastHero && !lastHero.caption && isPara(blocks[i]) && !blocks[i].heading && isCaptionText(blocks[i].plain)) {
      lastHero.caption = blocks[i].plain.replace(/\s+/g, ' ').trim()
      blocks[i].consumed = true
      i++
    }
    const introParas = []
    while (isPara(blocks[i]) && blocks[i].italicOnly && !blocks[i].heading) {
      introParas.push(blocks[i].md)
      blocks[i].consumed = true
      i++
    }
    intro = introParas.join('\n\n')
    if (isPara(blocks[i]) && /^[*\s]{3,}$/.test(blocks[i].plain)) blocks[i].consumed = true // the *** divider

    // The abstract only shows in the hover preview on the Topics page, not in the article.
    // In the Doc: a paragraph starting "Abstract:", or a heading "Abstract" with paragraphs under it.
    const a = blocks.findIndex((b) => isPara(b) && !b.consumed &&
      (b.heading ? /^abstract[:.]?$/i.test(b.plain) : /^abstract\s*[:.\-–—]/i.test(b.plain)))
    if (a >= 0) {
      const parts = []
      if (blocks[a].heading) {
        blocks[a].consumed = true
        for (let k = a + 1; isPara(blocks[k]) && !blocks[k].heading && !/^[*\s]{3,}$/.test(blocks[k].plain); k++) {
          parts.push(blocks[k].plain)
          blocks[k].consumed = true
        }
      } else {
        parts.push(blocks[a].plain.replace(/^abstract\s*[:.\-–—]\s*/i, ''))
        blocks[a].consumed = true
      }
      abstract = parts.join(' ').replace(/\s+/g, ' ').trim()
    }

    // Photos after a heading called "Gallery" go to the carousel at the bottom.
    const g = blocks.findIndex((b) => isPara(b) && b.heading && /^gallery$/i.test(b.plain))
    if (g >= 0) {
      blocks[g].consumed = true
      for (const b of blocks.slice(g + 1)) if (b.type === 'image') b.gallery = true
    }
  }

  let lastImg = null
  for (const b of blocks) {
    if (b.hero) continue
    if (b.type === 'image') {
      if (!b.caption) b.caption = '' 
      lastImg = b
      continue
    }
    if (b.type !== 'para') continue
    if (b.isMarker) {
      b.consumed = true
      continue
    }
    if (lastImg && !lastImg.caption && !b.heading && (b.italicOnly || isCaptionText(b.plain))) {
      lastImg.caption = b.plain.replace(/\s+/g, ' ').trim()
      lastImg.notes = b.notes || []
      b.consumed = true
    }
    lastImg = null // a caption has to come right under its photo
  }

  // Automatic figure numbers in the Doc arrive as a blank symbol (U+E907) instead of the
  // number. Captions that have one are numbered in order, so "Figure  . Flowers" → "Figure 2. Flowers".
  let autoN = 0
  for (const b of blocks) {
    if (b.type === 'image' && b.caption?.includes(AUTO_NUM)) b.caption = b.caption.replace(AUTO_NUM, String(++autoN))
  }
  for (const b of blocks) {
    if (b.caption) b.caption = b.caption.replaceAll(AUTO_NUM, '').replace(/\s+/g, ' ').trim()
    if (b.type === 'para') b.md = b.md.replaceAll(AUTO_NUM, '')
  }
  if (title) title = title.replaceAll(AUTO_NUM, '').trim()
  if (byline) byline = byline.replaceAll(AUTO_NUM, '').trim()
  intro = intro.replaceAll(AUTO_NUM, '')

  const lines = []
  const hero = []
  const gallery = []
  let figN = 0
  let lastWasGroup = false
  for (const b of blocks) {
    if (b.hero || b.gallery) {
      try {
        const src = await downloadFigure(b.uri, kind, slug, ++figN)
        ;(b.hero ? hero : gallery).push({ src, caption: b.caption || '' })
      } catch (e) {
        console.warn(`   photo skipped (${kind}/${slug}): ${e.message}`)
      }
      continue
    }
    if (b.type === 'image') {
      try {
        const src = await downloadFigure(b.uri, kind, slug, ++figN)
        const hint = b.group ? 'group' : b.float ? `float-${b.float}` : ''
        const title = hint ? ` "${hint}"` : ''
        const refs = (b.notes || []).map((n) => `[^${n}]`).join('')
        const md = `![${(b.caption || '').replace(/[\[\]]/g, '')}](${src}${title})${refs}`
        // Photos from one table stay together so the site can show them side by side.
        if (b.group && lastWasGroup) lines[lines.length - 1] += '\n' + md
        else lines.push(md)
        lastWasGroup = !!b.group
      } catch (e) {
        console.warn(`   figure skipped (${kind}/${slug}): ${e.message}`)
      }
      continue
    }
    lastWasGroup = false
    if (b.type !== 'para' || b.consumed || b.isMarker) continue
    if (b.heading) lines.push(b.heading + b.md)
    else if (b.bullet) lines.push('- ' + b.md)
    else lines.push(b.md)
  }
  return { body: lines.join('\n\n').trim(), title, byline, intro, abstract, hero, gallery }
}

async function docUrlToMarkdown(url, kind, slug, name = '') {
  const id = docIdFromUrl(url)
  if (!id) return null
  fs.rmSync(path.join(IMG_ROOT, kind, slug), { recursive: true, force: true })
  const { data } = await docs.documents.get({ documentId: id })
  const blocks = docToBlocks(data)
  if (!hasRealContent(blocks)) return null 
  const w = await blocksToMarkdown(blocks, kind, slug, name)
  const notes = footnotesToMarkdown(data)
  if (notes && w.body) w.body = `${w.body}\n\n${notes}`
  return w.body || w.hero.length || w.intro ? w : null
}

// ---- main ----
async function main() {
  fs.rmSync(IMG_ROOT, { recursive: true, force: true })
  fs.mkdirSync(IMG_ROOT, { recursive: true })

  const trees = await readTab('Sheet1')
  const species = await readTab('Species')
  const topics = await readTab('Topics')

  const TREE_WRITEUPS = {}
  const SPECIES_WRITEUPS = {}

  for (const t of trees) {
    const id = String(t.id).trim()
    if (!id || !t.writeup_doc) continue
    const w = await docUrlToMarkdown(t.writeup_doc, 'trees', id)
    if (w) TREE_WRITEUPS[id] = w
  }
  // Headers are matched in any capitalization.
  const col = (row, name) => {
    const key = Object.keys(row).find((k) => k.trim().toLowerCase() === name)
    return String((key && row[key]) || '').trim()
  }
  // Species tab: slug (or "web address tail") | name | doc_url
  const speciesSlug = (s) => col(s, 'slug') || col(s, 'web address tail')
  for (const s of species) {
    const slug = speciesSlug(s)
    const link = col(s, 'doc_url')
    if (!slug || !link) continue
    try {
      const w = await docUrlToMarkdown(link, 'species', slug, col(s, 'name'))
      if (w) SPECIES_WRITEUPS[slug] = w
    } catch (e) {
      console.warn(`   ⚠ skipped species ${slug}: ${e.message}`)
    }
  }

  // Topics tab: ID | Title | Link  (headers can be in any capitalization)
  const TOPIC_WRITEUPS = {}
  for (const t of topics) {
    const id = col(t, 'id').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
    const link = col(t, 'link')
    if (!id || !link) continue
    try {
      const w = await docUrlToMarkdown(link, 'topics', id)
      if (w) TOPIC_WRITEUPS[id] = { ...w, name: col(t, 'title') || w.title || id }
    } catch (e) {
      console.warn(`   ⚠ skipped topic ${id}: ${e.message}`)
    }
  }

  const SPECIES_SLUGS = {}
  // Optional "other names" column: other spellings used in Sheet1, separated by commas.
  // Trees with those names are listed on this species' page.
  const SPECIES_ALIASES = {}
  for (const s of species) {
    const name = col(s, 'name')
    const slug = speciesSlug(s)
    if (name && slug) SPECIES_SLUGS[name] = slug
    for (const other of col(s, 'other names').split(',').map((x) => x.trim()).filter(Boolean)) {
      if (name) SPECIES_ALIASES[other] = name
    }
  }

  const banner = '// AUTO-GENERATED by scripts/sync_writeups.mjs — do not hand-edit.\n\n'
  const out = banner +
    `export const TREE_WRITEUPS = ${JSON.stringify(TREE_WRITEUPS, null, 2)}\n\n` +
    `export const SPECIES_WRITEUPS = ${JSON.stringify(SPECIES_WRITEUPS, null, 2)}\n\n` +
    `export const SPECIES_SLUGS = ${JSON.stringify(SPECIES_SLUGS, null, 2)}\n\n` +
    `export const SPECIES_ALIASES = ${JSON.stringify(SPECIES_ALIASES, null, 2)}\n\n` +
    `export const TOPIC_WRITEUPS = ${JSON.stringify(TOPIC_WRITEUPS, null, 2)}\n`
  fs.writeFileSync(OUT_JS, out)
}

main().catch((e) => {
  console.error('❌', e.message)
  process.exit(1)
})
