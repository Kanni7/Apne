import { AVATAR_NAMES, type AashnaLook } from '../state/types'

export const portraits = {
  braid: {
    name: AVATAR_NAMES.braid,
    skin: ['#eab38a', '#df9e74', '#bd7757'], neck: '#c98965', ear: '#cd8c69',
    kurta: '#ad5047', trim: '#ffd58d', paper: ['#fff4ce', '#f4cc88'],
    back: 'M43 78 C39 40 62 17 96 17 C136 9 158 40 158 80 C158 110 170 136 156 158 Q146 175 122 168 L65 162 Q35 157 41 130 Q47 106 43 78Z',
    fringe: 'M46 96 C38 68 45 34 71 23 C93 12 124 14 142 32 Q162 55 151 92 Q143 86 139 70 Q135 54 121 47 Q103 66 78 71 Q55 76 51 97 Q55 81 62 74 Q49 81 46 96Z',
    strands: 'M53 66 Q61 37 88 31 M61 66 Q86 62 104 45 M126 34 Q145 44 148 63 M75 51 Q92 44 100 33',
  },
  curls: {
    name: AVATAR_NAMES.curls,
    skin: ['#f3c39e', '#e4aa84', '#bb7d60'], neck: '#cc926f', ear: '#d69a79',
    kurta: '#302d34', trim: '#ece4d8', paper: ['#fff1d6', '#e9c6a2'],
    back: 'M42 82 C40 42 62 17 97 16 C132 11 157 34 159 73 C160 97 172 116 164 137 C159 153 171 166 156 185 L45 192 C31 179 39 163 33 151 C25 132 39 109 42 82Z',
    fringe: 'M98 21 C96 46 76 50 62 68 C50 86 57 113 49 129 C42 145 42 152 53 164 C40 162 34 150 38 134 C47 104 36 83 46 53 C55 26 76 15 98 17 C126 12 152 31 156 61 C164 95 149 117 159 141 C167 158 161 173 148 183 C155 166 146 154 145 145 C139 124 149 100 145 77 C143 58 123 51 106 39 Q99 34 98 21Z',
    strands: 'M94 25 C87 44 60 47 52 76 M87 24 C62 32 48 49 46 75 M103 23 C111 41 138 44 148 67 M111 23 Q143 32 152 57 M46 103 Q47 119 41 139 M153 111 Q148 132 156 149',
  },
  bob: {
    name: AVATAR_NAMES.bob,
    skin: ['#dbab81', '#c68e66', '#a06b4f'], neck: '#ae7755', ear: '#bd845f',
    kurta: '#e3d8c6', trim: '#39373a', paper: ['#f8efda', '#d7c9ad'],
    back: 'M47 88 C40 42 62 17 97 17 C139 13 161 41 155 84 Q154 97 147 106 C165 104 170 117 167 130 C165 143 179 150 175 164 Q173 179 162 187 Q166 172 153 162 C138 150 147 136 135 123 Q124 117 113 122 L69 120 Q50 113 47 88Z',
    fringe: 'M48 98 C40 74 43 42 62 28 C80 13 103 15 116 18 C145 22 159 45 155 72 Q154 88 147 100 Q146 86 141 75 C134 65 113 57 104 36 C97 48 79 52 67 61 C55 71 55 86 51 99Z',
    strands: 'M98 25 Q91 39 75 45 Q55 53 51 67 M108 25 C114 43 136 48 146 64 M117 26 Q136 37 146 52 M155 119 Q163 128 159 139 Q155 149 165 160',
  },
  bun: {
    name: AVATAR_NAMES.bun,
    skin: ['#d79b70', '#bf815a', '#995e45'], neck: '#ab704f', ear: '#bd7e5a',
    kurta: '#455c98', trim: '#edc978', paper: ['#fff5dc', '#c9d7e8'],
    back: 'M44 86 Q39 32 82 22 Q123 6 149 46 Q160 62 155 96 Q177 105 169 129 Q159 152 134 139 L72 138 Q43 119 44 86Z',
    fringe: 'M47 99 Q35 76 48 49 Q67 13 103 19 Q143 17 153 58 Q161 80 151 94 Q144 82 144 72 Q111 63 99 41 Q84 64 56 76 Q56 89 47 99Z',
    strands: 'M50 66 Q72 53 88 32 M57 67 Q80 56 94 35 M106 31 Q117 50 140 58 M115 30 Q128 43 142 49',
  },
  ponytail: {
    name: AVATAR_NAMES.ponytail,
    skin: ['#e7ab82', '#cc8e68', '#ad6a50'], neck: '#b97958', ear: '#cd906d',
    kurta: '#b76641', trim: '#ffdf9f', paper: ['#fff1d8', '#f1c5b0'],
    back: 'M49 59 Q26 51 25 82 Q24 102 31 117 Q38 138 21 146 Q40 154 48 138 Q54 154 43 162 Q70 157 66 130 L133 131 Q159 112 155 71 Q153 24 107 19 Q66 11 49 59Z',
    fringe: 'M48 98 Q42 84 44 61 Q46 27 81 20 Q133 6 151 48 Q162 72 151 94 Q146 78 138 66 Q119 64 103 49 Q110 63 119 68 Q93 64 81 49 Q73 71 55 78 Q55 88 48 98Z',
    strands: 'M53 61 Q56 41 75 33 M88 29 Q102 47 119 52 M110 29 Q128 34 139 49 M34 83 Q30 98 39 119',
  },
  beta: {
    name: AVATAR_NAMES.beta,
    skin: ['#e3a982', '#d09068', '#aa6c4e'], neck: '#bd7d5b', ear: '#c98866',
    kurta: '#2f6f68', trim: '#f3d08a', paper: ['#eef6ee', '#bcd6c4'],
    back: 'M47 90 C40 50 64 20 100 18 C136 20 160 50 153 90 Q150 72 142 62 L58 62 Q50 72 47 90Z',
    fringe: 'M49 92 C43 62 50 34 74 23 C96 13 128 15 144 28 C158 40 158 64 151 92 L148 92 C147 78 146 68 142 62 C134 54 122 51 108 52 C94 53 82 50 72 44 C68 52 62 58 57 62 C54 70 54 80 53 92Z',
    strands: 'M74 38 Q98 28 128 32 M66 48 Q90 37 116 39 M120 28 Q138 32 146 46',
  },
  karan: {
    name: AVATAR_NAMES.karan,
    skin: ['#cd9e79', '#af7e5f', '#855e4c'], neck: '#a47457', ear: '#ad7d60',
    kurta: '#25232d', trim: '#d3c6ae', paper: ['#eae8e2', '#bfc6cb'],
    back: 'M47 91 C39 74 35 54 43 38 C52 17 76 11 102 14 C137 9 158 31 156 64 Q155 83 148 100 L144 84 L57 84 L53 101Z',
    fringe: 'M50 100 C47 84 37 76 38 56 C37 34 57 17 80 14 C102 10 124 12 137 18 C154 23 159 40 157 60 Q157 78 149 95 L146 93 Q147 79 140 69 Q132 78 118 79 Q126 73 126 68 Q115 82 91 85 Q98 79 101 74 Q83 88 66 85 Q72 82 75 77 Q62 82 56 92 L53 101Z',
    strands: 'M47 55 C48 35 66 25 86 22 M53 70 C64 74 84 66 96 55 M78 76 Q105 68 115 46 M117 69 Q135 57 136 39',
  },
} as const satisfies Record<AashnaLook, unknown>

export function HairDetail({ look, hair }: { look: AashnaLook; hair: string }) {
  switch (look) {
    case 'curls':
      return <g>
        <path d="M49 113 C50 135 34 146 45 166 C52 179 67 181 65 196 C81 179 64 169 58 161 C47 146 61 132 49 113Z M149 119 C157 138 145 148 140 158 C132 177 146 182 132 198 C157 186 147 174 158 160 Q171 140 149 119Z" fill={hair}/>
        <path d="M48 142 C39 163 61 170 63 182 M154 141 C157 153 140 165 144 178" stroke="#6f5d5a" strokeWidth="1.4" fill="none" opacity=".7"/>
        <path d="M98 19 Q97 25 98 32" stroke="#bb9078" strokeWidth="1.4" fill="none" strokeLinecap="round"/>
      </g>
    case 'braid':
      return <>
        <path d="M142 128 Q159 125 161 139 Q163 147 156 151 Q162 161 153 168 Q156 178 147 182 Q147 192 137 197 Q140 189 136 183 Q129 176 137 167 Q129 158 137 150 Q130 139 142 128Z" fill={hair}/>
        <path d="M142 137 Q144 144 154 149 M153 153 Q150 160 141 164 M140 169 Q141 174 147 177" fill="none" stroke="#805648" strokeWidth="2.4" strokeLinecap="round"/>
        <path d="M136 181 L147 184" stroke="#f4bf63" strokeWidth="4.2" strokeLinecap="round"/>
      </>
    case 'bun':
      return <g fill="#fff5dd" stroke="#dac6a0" strokeWidth="1">
        {[[151,99],[157,103],[161,110],[162,118],[160,125]].map(([x,y]) => <ellipse key={y} cx={x} cy={y} rx="5.3" ry="4.8"/>)}
      </g>
    case 'ponytail':
      return <g fill="#d36669" stroke="#954956" strokeWidth="1.4" strokeLinejoin="round">
        <path d="M46 64 Q29 66 26 50 Q37 48 47 58 Q45 43 51 39 Q59 50 50 62 L46 77 L41 74Z"/>
        <circle cx="47" cy="61" r="4.4" fill="#f3aba1"/>
      </g>
    default: return null
  }
}
