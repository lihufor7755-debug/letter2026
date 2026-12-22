// 回禮可以挑的樣子：禮物盒、聖誕樹吊飾、襪子、畫框。
// 每種各有幾個款式，朋友挑一個，放進房間就長那個樣子。
import { C } from './paint.jsx'

// 每種回禮預設落在房間的哪一區（x、y 都是 0～1 的比例）
export const ZONES = {
  box: { x: [0.33, 0.69], y: [0.735, 0.795] }, // 樹下地毯（不要低到被下面的按鈕蓋住）
  ornament: { x: [0.475, 0.605], y: [0.47, 0.73] }, // 樹上
  sock: { x: [0.705, 0.885], y: [0.49, 0.515] }, // 壁爐檯
  frame: { x: [0.055, 0.265], y: [0.27, 0.53] }, // 左邊牆
}

const BOX_COLORS = [
  [C.red, C.mustard], ['#2f6b4f', C.cream], [C.night2, '#cfe0ff'], ['#8a4a86', C.mustard],
  [C.mustard, C.redDark], ['#c97b3a', C.cream],
]
const PLAIDS = ['url(#plaid-red)', 'url(#plaid-green)', 'url(#star-red)']

export const COUNTS = { box: 9, ornament: 8, sock: 6, frame: 6 }

function Box({ style = 0 }) {
  const plaid = style >= 6
  const [body, ribbon] = BOX_COLORS[style % 6]
  return (
    <svg viewBox="0 0 80 74" className="gl-svg">
      <rect x="8" y="30" width="64" height="38" rx="2" fill={plaid ? PLAIDS[style - 6] : body} stroke="#00000055" strokeWidth="1.2" />
      <rect x="36" y="30" width="8" height="38" fill={ribbon} />
      <rect x="4" y="20" width="72" height="14" rx="2" fill={plaid ? PLAIDS[style - 6] : body} stroke="#00000055" strokeWidth="1.2" />
      <rect x="36" y="20" width="8" height="14" fill={ribbon} />
      <path d="M40 20 Q26 4 20 12 Q18 20 40 20Z M40 20 Q54 4 60 12 Q62 20 40 20Z" fill={ribbon} />
      <circle cx="40" cy="19" r="3.4" fill={ribbon} stroke="#00000033" />
    </svg>
  )
}

function Ornament({ style = 0 }) {
  const cap = (
    <>
      <rect x="35" y="12" width="10" height="7" rx="1.5" fill={C.mustard} />
      <path d="M36 12 A4 4 0 0 1 44 12" fill="none" stroke={C.mustard} strokeWidth="2" />
    </>
  )
  const balls = [
    <circle cx="40" cy="44" r="23" fill={C.red} />,
    <circle cx="40" cy="44" r="23" fill="#2f6b4f" />,
    <circle cx="40" cy="44" r="23" fill={C.night2} />,
    <circle cx="40" cy="44" r="23" fill={C.mustard} />,
  ]
  if (style < 4)
    return (
      <svg viewBox="0 0 80 80" className="gl-svg">
        <path d="M40 0 V14" stroke="#00000055" strokeWidth="1.4" />
        {balls[style]}
        <path d="M18 40 Q40 50 62 40 M18 50 Q40 58 62 50" stroke="#ffffff66" strokeWidth="2.4" fill="none" />
        <ellipse cx="31" cy="35" rx="5" ry="7" fill="#ffffff55" transform="rotate(-25 31 35)" />
        {cap}
      </svg>
    )
  if (style === 4) // 拐杖糖
    return (
      <svg viewBox="0 0 80 80" className="gl-svg">
        <path d="M40 72 V34 A14 14 0 0 1 68 34" fill="none" stroke={C.cream} strokeWidth="13" strokeLinecap="round" />
        <path d="M40 72 V34 A14 14 0 0 1 68 34" fill="none" stroke={C.red} strokeWidth="13" strokeLinecap="round" strokeDasharray="7 9" />
      </svg>
    )
  if (style === 5) // 星星
    return (
      <svg viewBox="0 0 80 80" className="gl-svg">
        <path d="M40 2 V14" stroke="#00000055" strokeWidth="1.4" />
        <path d="M40 14 l9 20 22 3-16 15 4 22-19-11-19 11 4-22-16-15 22-3z" fill={C.mustard} stroke="#b07f22" strokeWidth="2" strokeLinejoin="round" />
      </svg>
    )
  if (style === 6) // 鈴鐺
    return (
      <svg viewBox="0 0 80 80" className="gl-svg">
        <path d="M40 2 V12" stroke="#00000055" strokeWidth="1.4" />
        <path d="M40 12 Q22 20 20 54 H60 Q58 20 40 12Z" fill={C.mustard} stroke="#b07f22" strokeWidth="2" />
        <rect x="16" y="52" width="48" height="7" rx="3" fill="#d79a2c" />
        <circle cx="40" cy="64" r="6" fill="#d79a2c" />
      </svg>
    )
  return ( // 雪花
    <svg viewBox="0 0 80 80" className="gl-svg">
      <path d="M40 2 V12" stroke="#00000055" strokeWidth="1.4" />
      <g stroke={C.cream} strokeWidth="5" strokeLinecap="round">
        <path d="M40 14 V70 M16 28 L64 56 M64 28 L16 56" />
        <path d="M40 24 L32 18 M40 24 L48 18 M40 60 L32 66 M40 60 L48 66" strokeWidth="4" />
      </g>
    </svg>
  )
}

function Sock({ style = 0 }) {
  const col = [C.red, '#2f6b4f', C.night2, C.mustard, '#8a4a86', 'url(#plaid-red)'][style % 6]
  return (
    <svg viewBox="0 0 80 96" className="gl-svg">
      <path d="M26 16 V50 Q26 74 44 80 Q66 86 68 68 Q68 58 54 56 Q44 54 44 42 V16Z" fill={col} stroke="#00000044" strokeWidth="1.4" />
      <rect x="22" y="8" width="26" height="12" rx="4" fill={C.cream} />
      <circle cx="35" cy="6" r="3.4" fill={C.cream} />
    </svg>
  )
}

function Frame({ style = 0, src, locked, mosaic }) {
  const wood = ['#8a5236', '#5b3424', C.mustard, '#2f6b4f', C.redDark, '#9b8a79'][style % 6]
  return (
    <svg viewBox="0 0 100 100" className="gl-svg" preserveAspectRatio="xMidYMid meet">
      <defs>
        <clipPath id={`fr-${style}`}><rect x="12" y="12" width="76" height="76" /></clipPath>
      </defs>
      <rect x="4" y="4" width="92" height="92" rx="2" fill={wood} />
      <rect x="12" y="12" width="76" height="76" fill="#fffaf0" />
      {locked ? (
        <>
          {/* 上鎖：只畫那張 16×16 的馬賽克（原圖沒有傳過來）。沒有馬賽克的舊回禮就顯示毛玻璃 */}
          {mosaic ? (
            <image
              href={mosaic}
              x="12"
              y="12"
              width="76"
              height="76"
              preserveAspectRatio="xMidYMid slice"
              clipPath={`url(#fr-${style})`}
              style={{ imageRendering: 'pixelated' }}
            />
          ) : (
            <rect x="12" y="12" width="76" height="76" fill="#c9d3e8" />
          )}
          <path d="M43 52 v-5 a7 7 0 0 1 14 0 v5" fill="none" stroke="#2b2230" strokeWidth="3.4" opacity="0.75" />
          <rect x="39" y="51" width="22" height="17" rx="3" fill="#2b2230" opacity="0.75" />
        </>
      ) : (
        src && <image href={src} x="12" y="12" width="76" height="76" preserveAspectRatio="xMidYMid slice" clipPath={`url(#fr-${style})`} />
      )}
      <rect x="12" y="12" width="76" height="76" fill="none" stroke="#00000033" strokeWidth="1.5" />
      <path d="M50 4 L42 -8 M50 4 L58 -8" stroke="#00000055" strokeWidth="1.6" />
    </svg>
  )
}

/** 一份回禮在房間裡長什麼樣子 */
export default function GiftLook({ type = 'box', style = 0, src, locked, mosaic }) {
  if (type === 'ornament') return <Ornament style={style} />
  if (type === 'sock') return <Sock style={style} />
  if (type === 'frame') return <Frame style={style} src={src} locked={locked} mosaic={mosaic} />
  return <Box style={style} />
}

export const TYPE_NAMES = { box: '禮物盒', ornament: '吊飾', sock: '襪子', frame: '畫框' }
// 每種東西在房間裡佔多寬（房間寬度的比例）
export const SIZES = { box: 0.085, ornament: 0.055, sock: 0.05, frame: 0.1 }
