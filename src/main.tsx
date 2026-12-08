import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/atkinson-hyperlegible-next'
// One font per Indian script. Each downloads only when its letters are on the screen (its CSS names the letters it
// covers), so a phone in Hindi never fetches Telugu.
import '@fontsource-variable/noto-sans-devanagari'
import '@fontsource-variable/noto-sans-bengali'
import '@fontsource-variable/noto-sans-telugu'
import '@fontsource-variable/noto-sans-tamil'
import '@fontsource-variable/noto-sans-kannada'
import '@fontsource-variable/noto-sans-gujarati'
import '@fontsource-variable/noto-sans-gurmukhi'
import '@fontsource-variable/noto-sans-oriya'
import '@fontsource-variable/noto-sans-malayalam'
import '@fontsource-variable/noto-naskh-arabic'
import '@fontsource-variable/noto-sans-ol-chiki'
import '@fontsource-variable/fraunces'
import digitsUrl from '@fontsource-variable/noto-sans-devanagari/files/noto-sans-devanagari-latin-wght-normal.woff2?url'
import './styles/tokens.css'
import './styles/base.css'
import App from './App'
import { Crashed } from './shared/Crashed'

// Atkinson Hyperlegible draws 0 with a slash, which reads as "ø" in doses like "500". Take only the digits from
// Noto Sans instead; the family name comes first in --font-ui.
document.fonts.add(new FontFace('APNE Digits', `url(${digitsUrl})`, { unicodeRange: 'U+0030-0039', weight: '100 900' }))

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Crashed>
      <App />
    </Crashed>
  </StrictMode>,
)
