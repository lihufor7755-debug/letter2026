// 【暫時】開場試做 B：2.5D 插畫視差（SVG 圖層 + GSAP）
// 畫風：不透明水彩（gouache）＋手繪感。三個技巧：
//   1. #gouache 濾鏡：邊緣微微抖動（像手畫）＋顏料顆粒
//   2. 整張畫面蓋一層紙紋
//   3. 暖灰配色、格紋、一坨一坨的雪
// 每一層有自己的「深度」，鏡頭推近時近的層放大、移動得比遠的多，就有立體感。
// 故事和 A 一樣：雪夜遠景 → 推近小屋 → 門打開、有人出來招手 → 轉向信箱 → 信浮出來 → 淡出
import { useEffect, useMemo, useRef } from 'react'
import gsap from 'gsap'

// 世界座標：400 × 800（直式）。舞台固定 1:2，蓋滿螢幕。
const W = 400
const H = 800

// 配色（參考復古聖誕插畫：深藍夜、橄欖綠、磚紅、芥末黃、奶油白）
const C = {
  night0: '#16244f', night1: '#23386f', night2: '#3d5590',
  cream: '#f4ecdc', creamShade: '#d9d6e4', snowShade: '#b9c2dc',
  mtn1: '#2f4278', mtn2: '#41598f',
  olive: '#55683c', oliveDark: '#3d4f30', pine: '#2f4a3a',
  red: '#b8393a', redDark: '#8e2a2e', mustard: '#e3aa3e', glow: '#f6cf73',
  wood: '#8a4e33', woodDark: '#6a3826', ink: '#2b2230', skin: '#f2c9a8', cheek: '#e8786a',
}

function Layer({ depth, children, layerRef }) {
  return (
    <div className="pb-layer" data-depth={depth} ref={layerRef}>
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid meet" overflow="visible">
        <g filter="url(#gouache)">{children}</g>
      </svg>
    </div>
  )
}

// 共用的濾鏡與圖樣（放在一個看不見的 svg 裡，其他 svg 用 url(#id) 引用）
function Defs() {
  return (
    <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true">
      <defs>
        <filter id="gouache" filterUnits="userSpaceOnUse" x="-250" y="-250" width="900" height="1400">
          <feTurbulence type="fractalNoise" baseFrequency="0.045" numOctaves="2" seed="4" result="warp" />
          <feDisplacementMap in="SourceGraphic" in2="warp" scale="3.2" xChannelSelector="R" yChannelSelector="G" result="rough" />
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="9" result="grain" />
          <feColorMatrix in="grain" type="matrix" values="0 0 0 0 0.12  0 0 0 0 0.08  0 0 0 0 0.1  0 0 0 0.75 -0.42" result="specks" />
          <feComposite in="specks" in2="rough" operator="in" result="specksIn" />
          <feMerge>
            <feMergeNode in="rough" />
            <feMergeNode in="specksIn" />
          </feMerge>
        </filter>
        {/* 紅綠格紋（外套） */}
        <pattern id="plaid-red" width="8" height="8" patternUnits="userSpaceOnUse">
          <rect width="8" height="8" fill={C.red} />
          <rect width="8" height="2.4" y="2.8" fill={C.redDark} opacity="0.7" />
          <rect width="2.4" height="8" x="2.8" fill={C.redDark} opacity="0.7" />
          <rect width="8" height="0.6" y="6.8" fill={C.cream} opacity="0.55" />
          <rect width="0.6" height="8" x="6.8" fill={C.cream} opacity="0.55" />
        </pattern>
        {/* 奶油白＋紅條紋（圍巾） */}
        <pattern id="stripe" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(80)">
          <rect width="4" height="4" fill={C.cream} />
          <rect width="1.3" height="4" fill={C.red} opacity="0.8" />
        </pattern>
        {/* 紅底金星（信箱） */}
        <pattern id="star-red" width="18" height="18" patternUnits="userSpaceOnUse">
          <rect width="18" height="18" fill={C.red} />
          <path d="M0 9h18M9 0v18" stroke={C.redDark} strokeWidth="2.2" opacity="0.6" />
          <path d="M9 6.2l0.9 1.9 2.1 0.3-1.5 1.5 0.4 2.1-1.9-1-1.9 1 0.4-2.1-1.5-1.5 2.1-0.3z" fill={C.mustard} />
        </pattern>
        {/* 信封邊的格紋 */}
        <pattern id="plaid-green" width="6" height="6" patternUnits="userSpaceOnUse">
          <rect width="6" height="6" fill={C.cream} />
          <rect width="6" height="2" y="2" fill={C.olive} opacity="0.75" />
          <rect width="2" height="6" x="2" fill={C.olive} opacity="0.55" />
          <rect width="6" height="0.5" y="5" fill={C.red} />
        </pattern>
      </defs>
    </svg>
  )
}

function rng(seed) {
  let s = seed
  return () => ((s = (s * 16807) % 2147483647) / 2147483647)
}

// 手繪小雪花（米字）
function Flake({ x, y, r, o = 1, cls }) {
  return (
    <g transform={`translate(${x} ${y})`} stroke={C.cream} strokeWidth={r * 0.28} strokeLinecap="round" opacity={o} className={cls}>
      <path d={`M${-r} 0H${r}M0 ${-r}V${r}M${-r * 0.7} ${-r * 0.7}L${r * 0.7} ${r * 0.7}M${-r * 0.7} ${r * 0.7}L${r * 0.7} ${-r * 0.7}`} />
    </g>
  )
}

function Sky() {
  const stars = useMemo(() => {
    const r = rng(7)
    return Array.from({ length: 70 }, () => ({ x: r() * 440 - 20, y: r() * 440, s: r(), d: r() * 3 }))
  }, [])
  return (
    <>
      <defs>
        <linearGradient id="pb-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={C.night0} />
          <stop offset="0.6" stopColor={C.night1} />
          <stop offset="1" stopColor={C.night2} />
        </linearGradient>
      </defs>
      <rect x="-200" y="-200" width={W + 400} height={H + 400} fill="url(#pb-sky)" />
      {stars.map((st, i) =>
        st.s > 0.72 ? (
          <Flake key={i} x={st.x} y={st.y} r={3 + st.s * 3} o={0.85} cls="pb-twinkle" />
        ) : (
          <circle key={i} className="pb-twinkle" style={{ animationDelay: `${st.d}s` }} cx={st.x} cy={st.y} r={0.8 + st.s * 1.2} fill={C.cream} />
        ),
      )}
      {/* 彎月 */}
      <radialGradient id="pb-moon-glow">
        <stop offset="0" stopColor={C.glow} stopOpacity="0.35" />
        <stop offset="1" stopColor={C.glow} stopOpacity="0" />
      </radialGradient>
      <circle cx="305" cy="134" r="60" fill="url(#pb-moon-glow)" />
      <path d="M312 108 A28 28 0 1 0 322 160 A22 22 0 1 1 312 108Z" fill="#f3e3b5" />
    </>
  )
}

function Mountains() {
  return (
    <>
      <path d="M-200 520 Q-90 430 -40 405 Q10 430 60 468 Q110 410 150 382 Q200 430 260 478 Q300 430 340 410 Q400 450 460 498 L600 440 L600 1000 L-200 1000Z" fill={C.mtn1} />
      <path d="M150 382 Q138 392 126 404 Q136 400 142 406 Q150 398 156 408 Q164 398 174 402 Q162 390 150 382Z M340 410 Q330 418 320 428 Q330 424 336 430 Q344 422 350 432 Q356 424 362 426 Q352 416 340 410Z" fill={C.creamShade} />
      <path d="M-200 562 Q-80 480 -20 470 Q40 500 100 530 Q160 480 220 460 Q280 505 330 540 Q400 490 460 480 Q540 520 600 540 L600 1000 L-200 1000Z" fill={C.mtn2} />
    </>
  )
}

// 樹：三層橄欖綠＋每層一坨雪
function Pine({ x, y, s = 1, c = C.olive }) {
  const tiers = [
    [0, 38, 22],
    [-22, 30, 18],
    [-42, 21, 15],
  ]
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <rect x="-3.5" y="-4" width="7" height="12" fill={C.woodDark} />
      {tiers.map(([ty, w, h], i) => (
        <g key={i} transform={`translate(0 ${ty})`}>
          <path d={`M0 ${-h - 14} Q${-w * 0.45} ${-h * 0.4} ${-w} 0 Q0 6 ${w} 0 Q${w * 0.45} ${-h * 0.4} 0 ${-h - 14}Z`} fill={c} />
          <path d={`M${-w * 0.85} -2 Q${-w * 0.5} -8 ${-w * 0.2} -3 Q0 -9 ${w * 0.25} -3 Q${w * 0.55} -8 ${w * 0.85} -2 Q${w * 0.5} 3 0 1 Q${-w * 0.5} 3 ${-w * 0.85} -2Z`} fill={C.cream} />
        </g>
      ))}
      <path d="M0 -71 Q-6 -66 -5 -61 Q0 -64 5 -61 Q6 -66 0 -71Z" fill={C.cream} />
    </g>
  )
}

function Forest() {
  const trees = [
    [-60, 580, 1.1], [10, 560, 0.8], [60, 575, 1.0], [330, 565, 0.9], [380, 580, 1.15], [450, 570, 1.0],
    [110, 556, 0.6], [290, 553, 0.65], [-120, 590, 1.2],
  ]
  return (
    <>
      <path d="M-200 592 Q100 540 400 575 Q550 590 700 580 L700 1000 L-200 1000Z" fill={C.creamShade} />
      {trees.map(([x, y, s], i) => <Pine key={i} x={x} y={y} s={s} c={i % 3 === 0 ? C.pine : i % 2 ? C.oliveDark : C.olive} />)}
    </>
  )
}

const LIGHTS = [C.red, C.mustard, '#3f8a86', C.cream]

function Cabin({ doorRef, personRef, armRef }) {
  return (
    <>
      {/* 雪地：奶油白，陰影帶藍灰 */}
      <path d="M-200 640 Q60 590 220 610 Q420 630 620 622 L620 1000 L-200 1000Z" fill={C.cream} />
      <path d="M-200 668 Q80 628 260 646 Q440 662 620 650" fill="none" stroke={C.snowShade} strokeWidth="4" strokeLinecap="round" />
      <path d="M40 700 Q140 684 230 694" fill="none" stroke={C.snowShade} strokeWidth="3" strokeLinecap="round" />
      {/* 煙 */}
      {[0, 1, 2, 3].map((i) => (
        <circle key={i} className="pb-smoke" style={{ animationDelay: `${i * 0.9}s` }} cx="247" cy="490" r="6" fill={C.cream} opacity="0.7" />
      ))}
      <g transform="translate(200 620)">
        {/* 煙囪（磚） */}
        <rect x="38" y="-128" width="18" height="40" fill={C.redDark} />
        <path d="M38 -118h18M38 -108h18M38 -98h18M47 -128v10M43 -118v10M51 -108v10" stroke="#6a2024" strokeWidth="1.2" />
        <path d="M34 -128 Q36 -137 47 -135 Q58 -138 60 -128 Q47 -124 34 -128Z" fill={C.cream} />
        {/* 牆（木板） */}
        <rect x="-70" y="-75" width="140" height="75" fill={C.wood} />
        {[-63, -51, -39, -27, -15, -3].map((y) => (
          <path key={y} d={`M-70 ${y} Q0 ${y + 1.5} 70 ${y}`} stroke={C.woodDark} strokeWidth="1.6" fill="none" />
        ))}
        {/* 門洞（暖光） */}
        <rect x="-15" y="-52" width="30" height="52" fill={C.glow} />
        <rect x="-15" y="-52" width="30" height="52" fill={C.mustard} opacity="0.35" />
        {/* 人：紅格紋外套、條紋圍巾、紅臉頰 */}
        <g ref={personRef} opacity="0">
          <path d="M-12 0 Q-13 -16 -9 -26 Q0 -31 9 -26 Q13 -16 12 0Z" fill="url(#plaid-red)" />
          <path d="M-5 0 L-5 4 M5 0 L5 4" stroke={C.ink} strokeWidth="3.2" strokeLinecap="round" />
          <circle cx="0" cy="-35" r="8" fill={C.skin} />
          <path d="M-8.5 -36 Q-9 -46 0 -46 Q9 -46 8.5 -36 Q6 -41 0 -41 Q-6 -41 -8.5 -36Z" fill={C.ink} />
          <path d="M-8 -39 Q0 -53 8 -39Z" fill={C.olive} />
          <rect x="-8.5" y="-41" width="17" height="3.4" rx="1.5" fill={C.cream} />
          <circle cx="3" cy="-52" r="3" fill={C.cream} />
          <circle cx="-4.6" cy="-32.5" r="1.8" fill={C.cheek} opacity="0.75" />
          <circle cx="4.6" cy="-32.5" r="1.8" fill={C.cheek} opacity="0.75" />
          <path d="M-4 -35.5 Q-3 -34.5 -2 -35.5 M2 -35.5 Q3 -34.5 4 -35.5" stroke={C.ink} strokeWidth="0.8" fill="none" strokeLinecap="round" />
          <path d="M-1.5 -31.2 Q0 -30 1.5 -31.2" stroke={C.ink} strokeWidth="0.7" fill="none" />
          <path d="M-9 -28 Q0 -23 9 -28 L9 -25 Q0 -20 -9 -25Z" fill="url(#stripe)" />
          <path d="M5 -25 L7 -14 L10.5 -15 L8 -25Z" fill="url(#stripe)" />
          <path d="M-9 -22 Q-13 -15 -13.5 -9" stroke={C.redDark} strokeWidth="5" strokeLinecap="round" fill="none" />
          <circle cx="-13.5" cy="-8" r="2.8" fill={C.red} />
          <g ref={armRef}>
            <path d="M9 -22 Q14 -28 17 -34" stroke={C.redDark} strokeWidth="5" strokeLinecap="round" fill="none" />
            <circle cx="18" cy="-36" r="2.9" fill={C.red} />
          </g>
        </g>
        {/* 門（深綠，以左邊為軸打開） */}
        <g ref={doorRef}>
          <rect x="-15" y="-52" width="30" height="52" rx="1" fill={C.pine} />
          <path d="M-15 -36h30M-15 -18h30" stroke="#22382c" strokeWidth="1.4" />
          <circle cx="9" cy="-24" r="1.9" fill={C.mustard} />
        </g>
        {/* 窗：暖光＋窗格＋窗台上的雪 */}
        {[-48, 48].map((x) => (
          <g key={x} transform={`translate(${x} -45)`}>
            <rect x="-14" y="-12" width="28" height="24" fill={C.glow} className="pb-window" />
            <path d="M-14 -12 Q-6 -4 -9 12 L-14 12Z M14 -12 Q6 -4 9 12 L14 12Z" fill={C.red} opacity="0.85" />
            <path d="M0 -12 V12 M-14 0 H14" stroke={C.woodDark} strokeWidth="2.2" />
            <rect x="-16" y="-14" width="32" height="28" fill="none" stroke={C.woodDark} strokeWidth="3" />
            <path d="M-18 13 Q-10 9 -2 12 Q8 8 18 13 Q10 17 0 16 Q-10 17 -18 13Z" fill={C.cream} />
          </g>
        ))}
        {/* 花圈 */}
        <circle cx="0" cy="-62" r="7" fill="none" stroke={C.olive} strokeWidth="4.5" />
        <path d="M-3 -56 L0 -58 L3 -56 L1.5 -52 M-1.5 -52 L-3 -56" stroke={C.red} strokeWidth="1.6" fill="none" />
        {/* 屋頂＋一坨一坨的雪 */}
        <path d="M-88 -70 L0 -130 L88 -70Z" fill={C.woodDark} />
        <path d="M-94 -67 Q-96 -78 -84 -78 L0 -136 L84 -78 Q96 -78 94 -67 Q86 -58 76 -66 Q70 -56 60 -64 Q52 -55 42 -63 Q34 -54 22 -62 Q12 -54 2 -61 Q-8 -53 -18 -62 Q-28 -54 -38 -63 Q-48 -55 -56 -64 Q-66 -56 -74 -66 Q-84 -58 -94 -67Z" fill={C.cream} />
        <path d="M-60 -92 Q-30 -112 0 -128 M20 -116 Q40 -104 60 -92" stroke={C.creamShade} strokeWidth="2" fill="none" strokeLinecap="round" />
        {/* 屋簷燈串 */}
        <path d="M-84 -64 Q-63 -55 -42 -62 Q-21 -54 0 -60 Q21 -54 42 -62 Q63 -55 84 -64" stroke={C.ink} strokeWidth="0.8" fill="none" />
        {Array.from({ length: 13 }, (_, i) => {
          const x = -78 + i * 13
          const y = -60 + Math.abs(Math.sin(i * 1.6)) * 3
          return <circle key={i} cx={x} cy={y} r="2.3" fill={LIGHTS[i % 4]} className="pb-bulb" style={{ animationDelay: `${(i % 4) * 0.35}s` }} />
        })}
        {/* 門口小燈 */}
        <circle cx="-26" cy="-46" r="15" fill={C.glow} opacity="0.22" />
        <rect x="-29" y="-52" width="6" height="9" rx="2" fill={C.glow} />
      </g>
      {/* 雪人：紅圍巾 */}
      <g transform="translate(92 640)">
        <circle cx="0" cy="-12" r="14" fill={C.cream} />
        <path d="M-12 -6 Q0 2 12 -6" stroke={C.snowShade} strokeWidth="2" fill="none" />
        <circle cx="0" cy="-33" r="10" fill={C.cream} />
        <path d="M0 -33 L9 -31 L0 -30Z" fill={C.mustard} />
        <circle cx="-3" cy="-36" r="1.2" fill={C.ink} />
        <circle cx="3" cy="-36" r="1.2" fill={C.ink} />
        <path d="M-10 -26 Q0 -22 10 -26 L10 -22 Q0 -18 -10 -22Z M5 -23 L7 -12 L10 -13 L8 -23Z" fill="url(#plaid-red)" />
        <path d="M-13 -16 L-24 -26 M-19 -21 L-22 -15" stroke={C.woodDark} strokeWidth="1.6" strokeLinecap="round" />
      </g>
    </>
  )
}

function Mailbox({ lidRef, letterRef }) {
  return (
    <>
      <path d="M-200 790 Q150 700 620 760 L620 1100 L-200 1100Z" fill={C.cream} />
      <path d="M180 770 Q300 740 440 760" stroke={C.snowShade} strokeWidth="4" fill="none" strokeLinecap="round" />
      <g transform="translate(318 735)">
        <rect x="-5" y="-70" width="10" height="75" fill={C.woodDark} />
        <path d="M-14 2 Q0 -8 14 2 Q0 8 -14 2Z" fill={C.cream} />
        {/* 信：格紋信封邊＋紅蠟封，藏在箱子後面 */}
        <g ref={letterRef} opacity="0">
          <rect x="-28" y="-110" width="56" height="36" rx="2" fill="url(#plaid-green)" />
          <rect x="-24" y="-106" width="48" height="28" rx="1" fill={C.cream} />
          <path d="M-24 -106 L0 -88 L24 -106" fill="none" stroke={C.creamShade} strokeWidth="1.4" />
          <circle cx="0" cy="-89" r="5.5" fill={C.red} />
          <circle cx="0" cy="-89" r="3" fill="none" stroke={C.redDark} strokeWidth="1" />
        </g>
        {/* 箱身：紅底金星 */}
        <path d="M-30 -70 L-30 -100 Q-30 -122 0 -122 Q30 -122 30 -100 L30 -70Z" fill="url(#star-red)" />
        <path d="M-33 -101 Q-34 -126 0 -128 Q34 -126 33 -101 Q24 -95 16 -103 Q8 -96 0 -104 Q-8 -96 -16 -103 Q-24 -95 -33 -101Z" fill={C.cream} />
        {/* 旗子 */}
        <rect x="30" y="-108" width="4" height="30" fill={C.mustard} />
        <path d="M30 -108 L48 -104 L30 -98Z" fill={C.mustard} />
        {/* 前蓋（以底邊為軸往下翻） */}
        <g ref={lidRef}>
          <path d="M-22 -70 L-22 -98 Q-22 -114 0 -114 Q22 -114 22 -98 L22 -70Z" fill={C.redDark} />
          <path d="M-22 -70 L-22 -98 Q-22 -114 0 -114 Q22 -114 22 -98 L22 -70Z" fill="none" stroke={C.mustard} strokeWidth="1.2" strokeDasharray="3 3" />
          <circle cx="0" cy="-90" r="3" fill={C.mustard} />
        </g>
      </g>
    </>
  )
}

function SnowLayer({ n, size, speed, seed, blur = 0, flake = false }) {
  const flakes = useMemo(() => {
    const r = rng(seed)
    return Array.from({ length: n }, () => ({ l: r() * 100, d: -r() * speed, x: (r() - 0.5) * 40, o: 0.55 + r() * 0.45 }))
  }, [n, speed, seed])
  return (
    <div className={'pb-snow' + (flake ? ' pb-snow-flake' : '')} style={{ filter: blur ? `blur(${blur}px)` : undefined }}>
      {flakes.map((f, i) => (
        <i key={i} style={{ left: `${f.l}%`, width: size, height: size, opacity: f.o, animationDuration: `${speed}s`, animationDelay: `${f.d}s`, '--dx': `${f.x}px` }} />
      ))}
    </div>
  )
}

// 鏡頭：zoom（倍率）＋ 對準的點（世界座標）
const SHOTS = {
  wide: { zoom: 1, x: 200, y: 430 },
  cabin: { zoom: 2.3, x: 200, y: 560 },
  door: { zoom: 3.4, x: 203, y: 585 },
  mailbox: { zoom: 2.4, x: 300, y: 600 },
  letter: { zoom: 3.4, x: 318, y: 560 },
}

export default function ProtoB({ onDone }) {
  const layers = useRef([])
  const fadeRef = useRef()
  const doorRef = useRef()
  const personRef = useRef()
  const armRef = useRef()
  const lidRef = useRef()
  const letterRef = useRef()
  const doneRef = useRef(onDone)
  doneRef.current = onDone

  useEffect(() => {
    const cam = { ...SHOTS.wide }
    const apply = () => {
      for (const el of layers.current) {
        if (!el) continue
        const d = Number(el.dataset.depth)
        const z = 1 + (cam.zoom - 1) * d
        // 把對準的點拉到畫面中央（越近的層拉得越多）
        const tx = (W / 2 - cam.x) * d
        const ty = (H / 2 - cam.y) * d
        el.style.transformOrigin = `${(cam.x / W) * 100}% ${(cam.y / H) * 100}%`
        el.style.transform = `translate(${(tx / W) * 100}%, ${(ty / H) * 100}%) scale(${z})`
      }
    }
    apply()
    const to = (shot, vars) => ({ ...shot, onUpdate: apply, ...vars })
    // 轉軸：以各自的外框計算（0% = 左/上，100% = 右/下）
    gsap.set(doorRef.current, { transformOrigin: '0% 50%' })
    gsap.set(armRef.current, { transformOrigin: '0% 100%' })
    gsap.set(lidRef.current, { transformOrigin: '50% 100%' })
    gsap.set(personRef.current, { transformOrigin: '50% 100%' })
    gsap.set(letterRef.current, { transformOrigin: '50% 50%' })

    const tl = gsap.timeline({ delay: 0.4, onComplete: () => doneRef.current() })
    tl.to(cam, to(SHOTS.cabin, { duration: 5, ease: 'power2.inOut' }))
      .to(cam, to(SHOTS.door, { duration: 1.8, ease: 'power1.inOut' }))
      .to(doorRef.current, { scaleX: -0.35, duration: 1, ease: 'back.out(1.4)' }, '-=0.5')
      .to(personRef.current, { opacity: 1, duration: 0.3 }, '<0.2')
      .fromTo(personRef.current, { scale: 0.85, y: -2 }, { scale: 1.15, y: 10, duration: 1.4, ease: 'power1.out' }, '<')
      .to(armRef.current, { rotation: -35, duration: 0.28, yoyo: true, repeat: 7, ease: 'sine.inOut' })
      .to(cam, to(SHOTS.cabin, { duration: 1.6, ease: 'power1.inOut' }), '<')
      .to(cam, to(SHOTS.mailbox, { duration: 2.4, ease: 'power2.inOut' }), '+=0.2')
      .to(lidRef.current, { scaleY: -0.25, duration: 0.8, ease: 'back.out(1.6)' }, '-=0.4')
      .to(letterRef.current, { opacity: 1, duration: 0.2 })
      .fromTo(letterRef.current, { y: 30 }, { y: -62, duration: 1.6, ease: 'power2.out' }, '<')
      .to(letterRef.current, { rotation: -6, duration: 1.4, ease: 'sine.inOut' }, '<')
      .to(cam, to(SHOTS.letter, { duration: 1.8, ease: 'power2.inOut' }), '<0.3')
      .to(fadeRef.current, { opacity: 1, duration: 0.9, ease: 'power1.in' }, '-=0.5')
    return () => tl.kill()
  }, [])

  const L = (i) => (el) => (layers.current[i] = el)

  return (
    <div className="pb-root">
      <Defs />
      <div className="pb-stage">
        <Layer depth={0.06} layerRef={L(0)}><Sky /></Layer>
        <Layer depth={0.25} layerRef={L(1)}><Mountains /></Layer>
        <SnowLayer n={50} size={2} speed={14} seed={3} />
        <Layer depth={0.55} layerRef={L(2)}><Forest /></Layer>
        <Layer depth={1} layerRef={L(3)}>
          <Cabin doorRef={doorRef} personRef={personRef} armRef={armRef} />
        </Layer>
        <SnowLayer n={40} size={4.5} speed={9} seed={11} />
        <Layer depth={1.25} layerRef={L(4)}><Mailbox lidRef={lidRef} letterRef={letterRef} /></Layer>
        <SnowLayer n={14} size={14} speed={6} seed={23} blur={0.6} flake />
      </div>
      {/* 紙紋：整張畫面蓋一層，不跟鏡頭動 */}
      <div className="pb-paper" />
      <div ref={fadeRef} className="proto-fade" />
    </div>
  )
}
