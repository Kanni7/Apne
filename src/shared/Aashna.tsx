import { useEffect, useId, useRef, type PointerEvent, type RefObject } from 'react'
import { useAppState } from '../state/store'
import { manOf, type AashnaLook } from '../state/types'
import { portraits, HairDetail } from './portraits'
import { HerminaFeatures } from './HerminaFeatures'
import { ManFeatures } from './ManFeatures'
import { ShrutiFeatures } from './ShrutiFeatures'
import './Aashna.css'

export type AashnaMood = 'idle' | 'listening' | 'thinking' | 'speaking' | 'happy' | 'concerned'

interface Props {
  mood: AashnaMood
  size: number
  look?: AashnaLook
  level?: RefObject<number>
  onPress?: () => void
  label: string
}

const FACE = 'M50 85 C49 54 69 31 100 31 C133 31 152 55 150 88 L147 108 C144 129 124 149 102 150 C80 151 56 135 52 111 Z'
// Beta and Karan: a squarer jaw, a thicker neck, broader shoulders.
const KARAN_FACE = 'M53 83 C52 49 72 30 100 30 C128 30 148 49 147 83 L143 107 Q140 127 123 142 Q113 151 100 152 Q87 151 77 142 Q60 127 57 107Z'
const MAN_FACE = 'M51 84 C50 50 71 30 100 30 C129 30 150 50 149 84 L147 110 C145 131 125 149 100 150 C75 149 55 131 53 110 Z'
const MAN_NECK = 'M84 132 L116 132 Q115 147 123 152 Q114 164 100 166 Q86 164 77 152 Q85 147 84 132Z'
const MAN_SHOULDERS = 'M18 199 Q24 158 76 151 L124 151 Q176 158 182 199Z'

export function Aashna({ mood, size, level, onPress, label, look }: Props) {
  const saved = useAppState().settings.avatar
  const style = look ?? saved ?? 'braid'
  const shruti = style === 'curls'
  const hermina = style === 'bob'
  const karan = style === 'karan'
  const man = !!manOf(style)
  const darkHair = shruti || hermina || man
  const art = portraits[style]
  const id = useId()
  const paint = (name: string) => `url(#${id}-${name})`
  const portrait = useRef<SVGSVGElement>(null)
  const happy = mood === 'happy'
  const worried = mood === 'concerned'

  function follow(event: PointerEvent<SVGSVGElement>) {
    if (event.pointerType === 'touch' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const box = event.currentTarget.getBoundingClientRect()
    const dx = (event.clientX - box.left) / box.width - 0.5
    const dy = (event.clientY - box.top) / box.height - 0.5
    event.currentTarget.style.setProperty('--look-x', dx * 5 + 'px')
    event.currentTarget.style.setProperty('--look-y', dy * 4 + 'px')
  }

  function resetLook() {
    portrait.current?.style.removeProperty('--look-x')
    portrait.current?.style.removeProperty('--look-y')
  }

  // Only voice-active portraits sample the audio meter. Other instances animate with CSS.
  useEffect(() => {
    const svg = portrait.current
    if (!svg || !level || (mood !== 'speaking' && mood !== 'listening')) return
    const media = window.matchMedia('(prefers-reduced-motion: reduce)')
    let frame = 0
    let amplitude = 0
    const draw = () => {
      amplitude += (Math.min(1, Math.max(0, level.current)) - amplitude) * 0.25
      svg.style.setProperty('--voice', amplitude.toFixed(3))
      frame = requestAnimationFrame(draw)
    }
    const sync = () => {
      cancelAnimationFrame(frame)
      if (!media.matches && !document.hidden) frame = requestAnimationFrame(draw)
      else svg.style.removeProperty('--voice')
    }
    sync()
    media.addEventListener('change', sync)
    document.addEventListener('visibilitychange', sync)
    return () => {
      cancelAnimationFrame(frame)
      media.removeEventListener('change', sync)
      document.removeEventListener('visibilitychange', sync)
      svg.style.removeProperty('--voice')
    }
  }, [level, mood])

  const face = (
    <svg ref={portrait} className="aashna-portrait" data-mood={mood} viewBox="0 0 200 200"
      width={size} height={size} aria-hidden="true" onPointerMove={follow} onPointerLeave={resetLook}>
      <defs>
        <radialGradient id={id + '-paper'} cx="35%" cy="28%" r="80%">
          <stop stopColor={art.paper[0]}/><stop offset="1" stopColor={art.paper[1]}/>
        </radialGradient>
        <radialGradient id={id + '-skin'} cx="42%" cy="39%" r="70%">
          <stop stopColor={art.skin[0]}/><stop offset=".68" stopColor={art.skin[1]}/><stop offset="1" stopColor={art.skin[2]}/>
        </radialGradient>
        <linearGradient id={id + '-hair'} x2=".65" y2="1">
          <stop stopColor={darkHair ? "#494044" : "#634039"}/><stop offset=".48" stopColor={darkHair ? "#242126" : "#382627"}/><stop offset="1" stopColor="#231b20"/>
        </linearGradient>
        <radialGradient id={id + '-cheek'}>
          <stop stopColor="#d66d69" stopOpacity=".64"/><stop offset="1" stopColor="#d66d69" stopOpacity="0"/>
        </radialGradient>
        {shruti && <pattern id={id + '-fabric'} width="14" height="14" patternUnits="userSpaceOnUse">
          <rect width="14" height="14" fill={art.kurta}/>
          <path d="M7 1 L13 7 7 13 1 7Z" fill="none" stroke={art.trim} strokeWidth="1.7" strokeDasharray="2.1 1.7"/>
        </pattern>}
        {hermina && <pattern id={id + '-fabric'} width="16" height="16" patternUnits="userSpaceOnUse" patternTransform="rotate(7)">
          <rect width="16" height="16" fill={art.kurta}/>
          <path d="M4 0 V16 M0 4 H16" stroke="#484347" strokeWidth="4" opacity=".76"/>
          <path d="M10 0 V16 M0 10 H16" stroke="#817068" strokeWidth="1.5"/>
          <path d="M13 0 V16 M0 13 H16" stroke="#a37864" strokeWidth=".9"/>
        </pattern>}
        <clipPath id={id + '-crop'}><circle cx="100" cy="99" r="88"/></clipPath>
      </defs>
      <circle className="aashna-halo" cx="100" cy="99" r="91" fill="none" stroke="#cc893e" strokeWidth="2"/>
      <g clipPath={paint('crop')}>
        <circle cx="100" cy="99" r="88" fill={paint('paper')}/>
        {/* Hair behind the ears and the cotton kurta neckline. */}
        <path d={art.back} fill={paint('hair')}/>
        <path d={man ? MAN_SHOULDERS : 'M25 199 Q30 160 77 153 L122 153 Q168 158 178 199Z'} fill={karan ? art.skin[1] : shruti || hermina ? paint('fabric') : art.kurta}/>
        <path d={man ? MAN_NECK : 'M85 134 L114 134 Q111 149 122 154 Q120 167 100 177 Q80 169 77 154 Q88 150 85 134Z'} fill={art.neck}/>
        {karan ? <g>
          <path d="M55 157 L78 151 Q83 165 100 167 Q117 165 122 151 L145 157 Q140 181 151 199 H49 Q60 181 55 157Z" fill={art.kurta}/>
          <g fill="none" stroke={art.trim} strokeLinecap="round">
            <path d="M80 152 Q99 181 120 152" strokeWidth="1"/>
            <path d="M80 153 Q87 175 100 184 Q113 175 120 153" strokeWidth="1.2"/>
          </g>
          <rect x="98.8" y="182.8" width="2.4" height="3.5" rx=".8" fill={art.trim}/>
        </g> : man ? <g>
          {/* A band collar and a buttoned placket. */}
          <path d="M76 151 Q86 163 99 165 L99 174 Q84 171 74 159Z M124 151 Q114 163 101 165 L101 174 Q116 171 126 159Z" fill={art.trim}/>
          <path d="M100 174 V199" stroke={art.trim} strokeWidth="1.6"/>
          <g fill={art.trim}><circle cx="103.5" cy="182" r="1.9"/><circle cx="103.5" cy="192" r="1.9"/></g>
        </g> : hermina ? <g>
          <path d="M77 154 Q100 173 123 154 L119 193 H83Z" fill="#252529"/>
          <path d="M76 151 L88 175 L83 190 L65 159Z M124 151 L112 175 L117 190 L135 159Z" fill={paint('fabric')} stroke="#74685e" strokeWidth="1"/>
        </g> : <>
        <path d="M77 154 Q80 167 100 177 Q120 169 123 154" fill="none" stroke={art.trim} strokeWidth="3.5"/>
        <path d="M100 179 V191" stroke={art.trim} strokeWidth="2"/>
        </>}
        <g className="aashna-head">
          <g fill={art.ear}><ellipse cx="50" cy="99" rx="10" ry="14"/><ellipse cx="150" cy="99" rx="10" ry="14"/></g>
          {!shruti && !hermina && !man && <g fill="#f7c65c" stroke="#aa6b35" strokeWidth="1"><circle cx="47" cy="109" r="3.6"/><circle cx="154" cy="109" r="3.6"/></g>}
          <path d={shruti ? 'M51 83 C51 49 71 29 100 29 C129 29 149 49 149 83 L146 103 C143 127 117 151 100 151 C83 151 57 127 54 103Z' : hermina ? 'M51 83 C51 48 72 30 100 30 C128 30 149 48 149 83 L146 107 Q142 128 117 145 Q100 155 83 145 Q58 128 54 107Z' : karan ? KARAN_FACE : man ? MAN_FACE : FACE} fill={paint('skin')}/>
          {shruti ? <ShrutiFeatures id={id} mood={mood}/> : hermina ? <HerminaFeatures mood={mood}/> : man ? <ManFeatures id={id} mood={mood} karan={karan}/> : <g className="aashna-features">
            <ellipse cx="69" cy="113" rx="13" ry="8" fill={paint('cheek')}/>
            <ellipse cx="133" cy="113" rx="13" ry="8" fill={paint('cheek')}/>
            <circle cx="101" cy="77" r="2.8" fill="#9f3b3b"/>
            <g stroke="#49302c" strokeWidth="3.3" strokeLinecap="round" fill="none">
              <path d={worried ? 'M66 86 Q76 85 84 79' : 'M65 84 Q74 77 84 81'}/>
              <path d={worried ? 'M116 79 Q124 85 135 86' : 'M117 81 Q127 77 136 84'}/>
            </g>
            {[76, 125].map(x => (
              <g key={x} transform={`translate(${x} 96)`}>
                <g className="aashna-eye">
                  <ellipse rx="9.5" ry={happy ? 9 : 10} fill="#fff0db"/>
                  <g className="aashna-iris">
                    <ellipse rx="6.8" ry={happy ? 8 : 9} fill="#694331"/>
                    <ellipse rx="4.5" ry="6" fill="#2b2021"/>
                    <circle cx="-2.4" cy="-3.5" r="2.4" fill="#fff9ea"/>
                  </g>
                  <path d="M-10 0 C-9 -10 3 -14 10 -3" fill="none" stroke="#382727" strokeWidth="2.6" strokeLinecap="round"/>
                </g>
              </g>
            ))}
            <path d="M98 101 Q98 107 96 110 Q99 113 104 111" fill="none" stroke="#b97a56" strokeWidth="1.9" strokeLinecap="round"/>
            {worried ? <path d="M89 126 Q100 118 111 124" fill="none" stroke="#85473e" strokeWidth="3" strokeLinecap="round"/> :
              <g className="aashna-mouth">
                <path d={happy ? 'M80 121 Q100 129 121 119 Q117 138 101 139 Q88 138 80 121Z' : 'M84 121 Q100 127 117 120 Q110 133 100 133 Q90 132 84 121Z'} fill="#86423d"/>
                <path d={happy ? 'M84 123 Q101 129 117 122 Q103 135 84 123Z' : 'M88 123 Q101 127 113 122 Q102 130 88 123Z'} fill="#fff4df"/>
              </g>}
          </g>}
          <path d={art.fringe} fill={paint('hair')}/>
          <path d={art.strands} fill="none" stroke={darkHair ? "#786a68" : "#986956"} strokeWidth="2" strokeLinecap="round" opacity=".55"/>
          <HairDetail look={style} hair={paint('hair')}/>
        </g>
      </g>
    </svg>
  )

  return onPress ? (
    <button type="button" className="aashna-btn" onClick={onPress} aria-label={label} style={{ width: size, height: size, borderRadius: '50%' }}>
      {face}
    </button>
  ) : <div style={{ width: size, height: size }} role={label ? 'img' : undefined} aria-label={label || undefined}>{face}</div>
}
