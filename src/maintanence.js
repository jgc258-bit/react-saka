// ─── Maintenance mode settings ──────────────────────────────────────────────
// true  = the public sees only the home page + the maintenance message
// false = the site is open to everyone (turn this off when ready to launch)
export const MAINTENANCE = true

// Shown in the message: "…Please check back on January __."
export const RETURN_DATE = 'January 6th, 2027'

// The word that unlocks the full site on a device. Open the site once with
//   https://sacredcanopybali.com/?preview=THIS-WORD
// and that browser sees everything until you visit /?preview=off
export const PREVIEW_KEY = 'TriHitaKarana'
// ────────────────────────────────────────────────────────────────────────────

const STORAGE_KEY = 'sc-preview'

function readPreview() {
  try {
    const param = new URLSearchParams(window.location.search).get('preview')
    if (param === PREVIEW_KEY) localStorage.setItem(STORAGE_KEY, '1')
    if (param === 'off') localStorage.removeItem(STORAGE_KEY)
    return localStorage.getItem(STORAGE_KEY) === '1'
  } catch {
    return false
  }
}

// Read once when the page loads.
export const IS_PREVIEW = readPreview()

// True for everyone who should only see the maintenance version.
export const LOCKED = MAINTENANCE && !IS_PREVIEW
