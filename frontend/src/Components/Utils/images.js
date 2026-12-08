// The original image files were removed from the repo to keep it light.
// Brand images are served from Cloudinary; everything else uses a tiny inline SVG placeholder,
// so the app never ships heavy files and never shows a broken image.

export const LOGO_URL = 'https://res.cloudinary.com/dozs7ggs4/image/upload/v1702894592/LogoTHF_wldie6.png'
export const LOGIN_IMAGE_URL = 'https://res.cloudinary.com/dozs7ggs4/image/upload/v1716914866/home-fixma_x03waz.jpg'

const escapeXml = (text) =>
  String(text).replace(/[<>&'"]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '"': '&quot;' })[c])

/** A light SVG data URL with a label, e.g. placeholder('Món ăn'). */
export const placeholder = (label = 'TITFitness', { width = 400, height = 300, color = '#4682A9', fontSize = Math.round(height / 9) } = {}) => {
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='${width}' height='${height}' viewBox='0 0 ${width} ${height}'>
<defs><linearGradient id='g' x1='0' y1='0' x2='1' y2='1'><stop offset='0' stop-color='${color}'/><stop offset='1' stop-color='#91C8E4'/></linearGradient></defs>
<rect width='100%' height='100%' fill='url(#g)'/>
<text x='50%' y='50%' dominant-baseline='middle' text-anchor='middle' fill='white' font-family='Nunito, sans-serif' font-size='${fontSize}' font-weight='700'>${escapeXml(label)}</text>
</svg>`
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
}

export const FOOD_PLACEHOLDER = placeholder('Món ăn')
export const EXERCISE_PLACEHOLDER = placeholder('Bài tập', { color: '#624761' })

/** Avatar placeholder with the user's initial. */
export const avatarOf = (user) =>
  user?.avatar || placeholder((user?.lastFirstName || user?.userName || '?').trim().charAt(0).toUpperCase(), { width: 120, height: 120, fontSize: 60 })

/** Use as onError on <img> so a dead remote URL falls back to a placeholder. */
export const fallbackTo = (src) => (event) => {
  if (event.currentTarget.src !== src) event.currentTarget.src = src
}
