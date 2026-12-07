import type { AashnaMood } from './Aashna'

export function ManFeatures({ mood, id, karan }: { mood: AashnaMood; id: string; karan: boolean }) {
  const worried = mood === 'concerned'
  const happy = mood === 'happy'
  return (
    <g className="aashna-features">
      <g fill={'url(#' + id + '-cheek)'} opacity=".28">
        <ellipse cx="70" cy="112" rx="12" ry="6"/><ellipse cx="130" cy="112" rx="12" ry="6"/>
      </g>
      <g fill="#2f2321">
        {[false, true].map(mirror => (
          <path key={String(mirror)} transform={mirror ? 'translate(200 0) scale(-1 1)' : undefined}
            d={worried ? 'M62 84 Q74 83 87 76 L88 81 Q75 88 62 88Z' : 'M61 81 Q73 74 88 77 L88 82 Q74 80 62 85Z'}/>
        ))}
      </g>
      {[77, 123].map(x => (
        <g key={x} transform={`translate(${x} 95)`}>
          <g className="aashna-eye">
            <g transform={happy ? 'scale(1 .8)' : undefined}>
              <path d="M-10 0 Q0 -9 10 0 Q0 8 -10 0Z" fill="#f4e3cf"/>
              <g className="aashna-iris">
                <circle r="4.6" fill="#5b3b2c"/><circle r="2.9" fill="#261c1c"/>
                <circle cx="-1.3" cy="-1.6" r="1.1" fill="#fff4e0"/>
              </g>
              <path d="M-10 0 Q0 -10 10 0" fill="none" stroke="#2f2321" strokeWidth="2.2" strokeLinecap="round"/>
            </g>
          </g>
        </g>
      ))}
      <path d={karan ? 'M99 95 Q99 105 95 112 Q94 115 98 115 M101 116 Q105 113 108 114' : 'M99 96 Q99 107 94 112 Q96 115 100 114 Q104 115 106 112'} fill="none" stroke="#9a6247" strokeWidth="1.9" strokeLinecap="round"/>
      {worried ? <path d="M88 131 Q100 124 112 131" stroke="#7e4038" strokeWidth="2.8" fill="none" strokeLinecap="round"/> :
        <g className="aashna-mouth">
          <path d={happy ? 'M83 124 Q100 130 117 124 Q111 139 100 139 Q89 139 83 124Z' : karan ? 'M85 126 Q93 124 97 123 Q100 125 103 123 Q110 124 115 126 Q108 132 100 132 Q92 132 85 126Z' : 'M86 125 Q100 129 114 125 Q108 133 100 133 Q92 133 86 125Z'} fill="#8e4c44"/>
          {karan && !happy && <path d="M86 126 Q100 128 114 126" fill="none" stroke="#70463d" strokeWidth="1.1"/>}
          {happy && <path d="M86 126 Q100 131 114 126 Q100 134 86 126Z" fill="#fff4e0"/>}
          {mood === 'speaking' && <ellipse cx="100" cy="128.5" rx="8" ry="2.4" fill="#5a2e2b"/>}
        </g>}
    </g>
  )
}
