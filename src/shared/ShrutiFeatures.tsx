import type { AashnaMood } from './Aashna'

const eye = 'M-12 0 Q-2 -11 12 0 Q1 9 -12 0Z'

export function ShrutiFeatures({ mood, id }: { mood: AashnaMood; id: string }) {
  const worried = mood === 'concerned'
  const happy = mood === 'happy'
  return (
    <g className="aashna-features">
      <defs><clipPath id={id + '-lid'}><path d={eye}/></clipPath></defs>
      <g fill={'url(#' + id + '-cheek)'} opacity=".48">
        <ellipse cx="70" cy="109" rx="13" ry="7"/><ellipse cx="130" cy="109" rx="13" ry="7"/>
      </g>
      <g fill="#50372e">
        {[false, true].map(mirror => (
          <path key={String(mirror)} transform={mirror ? 'translate(200 0) scale(-1 1)' : undefined}
            d={worried ? 'M62 83 Q72 81 85 75 L87 78 Q75 84 62 83Z' : 'M61 81 Q68 73 78 75 Q85 76 88 81 Q74 76 61 81Z'}/>
        ))}
      </g>
      {[77, 123].map(x => (
        <g key={x} transform={`translate(${x} 93) scale(1 ${happy ? .82 : 1})`}>
          <g className="aashna-eye">
            <path d={eye} fill="#fae4ce"/>
            <g clipPath={'url(#' + id + '-lid)'}>
              <g className="aashna-iris">
                <circle cx="1" cy="-1" r="6.3" fill="#734936"/><circle cx="1" cy="-1" r="3.9" fill="#332425"/>
                <circle cx="-.8" cy="-3" r="1.45" fill="#fff3df"/>
              </g>
            </g>
            <path d="M-12 0 Q-2 -13 12 0 Q0 -9 -12 1Z" fill="#432a27"/>
            <path d="M-9 3 Q1 8 10 2" fill="none" stroke="#ac7159" strokeWidth=".9"/>
          </g>
        </g>
      ))}
      <path d="M99 95 Q99 105 95 110 Q93 113 97 113 M99 114 Q101 115 103 113 Q105 111 107 112" fill="none" stroke="#ba805f" strokeWidth="1.7" strokeLinecap="round"/>
      <circle cx="115" cy="111" r=".95" fill="#94604e"/>
      {worried ? <path d="M85 128 Q100 120 115 128" stroke="#9d514e" strokeWidth="2.6" fill="none" strokeLinecap="round"/> :
        <g className="aashna-mouth">
          <path d={happy ? 'M80 122 Q90 125 97 123 Q100 125 103 123 Q112 124 120 122 Q112 135 100 135 Q88 135 80 122Z' : 'M83 123 Q91 125 97 123 Q100 125 103 123 Q111 125 117 123 Q110 133 100 133 Q90 133 83 123Z'} fill="#cf746b"/>
          {mood === 'speaking'
            ? <path d="M85 124 Q100 128 115 124 Q110 132 100 132 Q90 132 85 124Z" fill="#693637"/>
            : <path d="M84 124 Q100 129 116 123" fill="none" stroke="#a74f4c" strokeWidth="1.6" strokeLinecap="round"/>}
          <path d="M94 131 Q100 133 106 131" fill="none" stroke="#e99283" strokeWidth="1.2" strokeLinecap="round"/>
        </g>}
    </g>
  )
}
