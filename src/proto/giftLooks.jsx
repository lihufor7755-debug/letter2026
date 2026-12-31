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

export const COUNTS = { box: 9, ornament: 8, sock: 6, frame: 6, wish: 6, balloon: 6, cracker: 5 }

// 跨年房間的四個區
export const NY_ZONES = {
  wish: { x: [0.26, 0.74], y: [0.43, 0.52] }, // 掛在燈串上
  balloon: { x: [0.12, 0.88], y: [0.17, 0.30] }, // 飄在上面
  cracker: { x: [0.70, 0.93], y: [0.40, 0.56] }, // 門邊的牆上
  frame: { x: [0.08, 0.30], y: [0.24, 0.52] }, // 左邊那面牆
}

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

// 願望籤：吊牌，上面幾條字的筆畫（點開才看得到真的內容）
function Wish({ style = 0 }) {
  const paper = ['#f4ecdc', '#ffe9c9', '#ffd9d2', '#dff0e6', '#e3e6fb', '#fff3b8'][style % 6]
  return (
    <svg viewBox="0 0 60 104" className="gl-svg">
      <path d="M30 0 V18" stroke="#b07f22" strokeWidth="2" />
      <path d="M8 18 H52 L46 96 Q30 104 14 96Z" fill={paper} stroke="#b9a98a" strokeWidth="1.6" />
      <circle cx="30" cy="24" r="3" fill="none" stroke="#b9a98a" strokeWidth="1.4" />
      <path d="M17 40 H43 M17 52 H43 M17 64 H37" stroke="#9c8f7a" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M14 96 Q30 104 46 96" fill="none" stroke="#b9a98a" strokeWidth="1.6" />
    </svg>
  )
}

// 氣球
function Balloon({ style = 0 }) {
  const col = [C.red, '#e3aa3e', '#9fd0e8', '#f2a0b0', '#8fc99a', '#b79ce0'][style % 6]
  return (
    <svg viewBox="0 0 60 104" className="gl-svg">
      <path d="M30 46 Q35 70 27 96" stroke={C.cream} strokeWidth="1.6" fill="none" />
      <ellipse cx="30" cy="30" rx="23" ry="28" fill={col} />
      <path d="M26 56 L30 48 L34 56Z" fill={col} />
      <ellipse cx="22" cy="20" rx="6" ry="9" fill="#ffffff" opacity="0.4" transform="rotate(-20 22 20)" />
    </svg>
  )
}

// 鞭炮：一串紅色小炮
function Cracker({ style = 0 }) {
  const col = [C.red, '#c9472e', '#d4335a', '#e3aa3e', '#8e2a2e'][style % 5]
  return (
    <svg viewBox="0 0 54 104" className="gl-svg">
      <path d="M27 0 V96" stroke="#8e2a2e" strokeWidth="2" />
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <g key={i}>
          <rect x={i % 2 ? 29 : 7} y={10 + i * 14} width="18" height="12" rx="3" fill={col} stroke="#6a2024" strokeWidth="1.2" />
          <path d={`M${i % 2 ? 29 : 7} ${16 + i * 14} h18`} stroke="#e3aa3e" strokeWidth="1.6" />
        </g>
      ))}
      <path d="M27 96 q-5 6 0 8 q5 -2 0 -8" fill="#e3aa3e" />
    </svg>
  )
}

/** 一份回禮在房間裡長什麼樣子 */
export default function GiftLook({ type = 'box', style = 0, src, locked, mosaic }) {
  if (type === 'wish') return <Wish style={style} />
  if (type === 'balloon') return <Balloon style={style} />
  if (type === 'cracker') return <Cracker style={style} />
  if (type === 'ornament') return <Ornament style={style} />
  if (type === 'sock') return <Sock style={style} />
  if (type === 'frame') return <Frame style={style} src={src} locked={locked} mosaic={mosaic} />
  return <Box style={style} />
}

export const TYPE_NAMES = { box: '禮物盒', ornament: '吊飾', sock: '襪子', frame: '畫框' }
export const NY_TYPE_NAMES = { wish: '願望籤', balloon: '氣球', cracker: '鞭炮', frame: '相框' }
/** 這一季有哪幾種可以挑 */
export const typeNamesFor = (season) => (season === 'ny' ? NY_TYPE_NAMES : TYPE_NAMES)
export const zonesFor = (season) => (season === 'ny' ? NY_ZONES : ZONES)
// 每種東西在房間裡佔多寬（房間寬度的比例）
export const SIZES = { box: 0.085, ornament: 0.055, sock: 0.05, frame: 0.1, wish: 0.042, balloon: 0.055, cracker: 0.045 }
