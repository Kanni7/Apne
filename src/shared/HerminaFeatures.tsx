import type { AashnaMood } from './Aashna'

export function HerminaFeatures({ mood }: { mood: AashnaMood }) {
  const concerned = mood === 'concerned'
  return <g className="aashna-features">
    {[76, 124].map(x => (
      <g key={x} transform={`translate(${x} 94)`}>
        <g transform={x === 124 ? 'scale(-1 1)' : undefined}>
          <path d={concerned ? 'M-14 -10 Q-4 -13 10 -20 L12 -17 Q0 -10 -14 -10Z' : 'M-14 -12 Q-6 -21 10 -16 L12 -13 Q-3 -16 -14 -12Z'} fill="#422c26"/>
        </g>
        <g className="aashna-eye">
          <g transform={mood === 'happy' ? 'scale(1 .82)' : undefined}>
            <path d="M-10 0 Q0 -10 10 0 Q0 9 -10 0Z" fill="#f2dbc5"/>
            <g className="aashna-iris">
              <ellipse rx="4.4" ry="4.6" fill="#604131"/><circle r="2.8" fill="#302322"/>
              <circle cx="-1.2" cy="-1.8" r="1.1" fill="#fff3dd"/>
            </g>
            <path d="M-10 0 Q0 -11 10 0 Q0 -7 -10 1Z" fill="#382824"/>
          </g>
        </g>
      </g>
    ))}
    <path d="M99 95 Q99 106 94 111 Q93 114 97 114 M100 115 Q103 112 107 113" fill="none" stroke="#9d664a" strokeWidth="1.7" strokeLinecap="round"/>
    <g className="aashna-mouth">
      <path d={concerned ? 'M86 128 Q100 117 114 128 Q101 125 86 128Z' : 'M85 123 Q92 122 97 121 Q100 123 103 121 Q109 122 115 123 Q101 136 85 123Z'} fill="#a55e55"/>
      <path d={concerned ? 'M86 128 Q100 122 114 128' : mood === 'happy' ? 'M84 121 Q100 130 116 121' : 'M86 124 Q100 126 114 123'} stroke="#78453f" strokeWidth="1.4" strokeLinecap="round" fill="none"/>
      {mood === 'speaking' && <ellipse cx="100" cy="125" rx="9" ry="2.6" fill="#643832"/>}
    </g>
    <g stroke="#867469" strokeWidth="1.75" strokeLinejoin="round">
      <path d="M57 86 Q73 82 91 86 Q95 87 93 96 Q92 107 78 108 Q62 110 59 99Z M143 86 Q127 82 109 86 Q105 87 107 96 Q108 107 122 108 Q138 110 141 99Z" fill="#f9f0df" fillOpacity=".09"/>
      <path d="M93 90 Q100 85 107 90 M57 88 L49 86 M143 88 L151 86" fill="none"/>
    </g>
  </g>
}
