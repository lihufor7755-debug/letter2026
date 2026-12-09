// 【暫時】開場試做 B：2.5D 插畫視差（SVG 圖層 + GSAP）
// 畫風：不透明水彩（gouache）＋手繪感。三個技巧：
//   1. roughen.js：一開始把所有形狀的邊緣畫抖（像手畫）
//   2. 整張畫面蓋一層紙紋
//   3. 暖灰配色、格紋、一坨一坨的雪
// 每一層有自己的「深度」，鏡頭推近時近的層放大、移動得比遠的多，就有立體感。
// 故事：雪夜遠景 → 推近小屋 → 門打開、有人出來招手 → 轉向信箱 → 輸入密碼開鎖 → 信飛出來 → 互動拆信（Unbox.jsx）
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import gsap from 'gsap'
import { C, Defs, Flake, SnowLayer, rng } from './paint.jsx'
import Unbox from './Unbox.jsx'
import { roughen } from './roughen.js'
import LockTag from './LockTag.jsx'
import { track } from '../lib/track.js'
import { PASSWORD_PATTERN, decryptJson, deriveFromPassword } from '../lib/letterCrypto.js'

// 小人的頭髮和鹿角顏色
const HAIR = '#8a6b52'
const HAIR_DARK = '#4a2f28'
const ANTLER = '#8a6f5a'

// 世界座標：400 × 800（直式）。舞台固定 1:2，蓋滿螢幕。
const W = 400
const H = 800

function Layer({ depth, children, layerRef, tile = false }) {
  const svgRef = useRef()
  useLayoutEffect(() => roughen(svgRef.current), [])
  return (
    <div className="pb-layer" data-depth={depth} ref={layerRef}>
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid meet" overflow="visible">
        {tile ? [-1600, -1200, -800, -400, 0, 400, 800, 1200, 1600].map((dx) => <g key={dx} transform={`translate(${dx} 0)`}>{children}</g>) : children}
      </svg>
    </div>
  )
}

function Sky() {
  const stars = useMemo(() => {
    const r = rng(7)
    return Array.from({ length: 160 }, () => ({ x: r() * 1800 - 700, y: r() * 440, s: r(), d: r() * 3 }))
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
      <rect data-smooth x="-3000" y="-3000" width="6400" height="7000" fill="url(#pb-sky)" />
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
      <path d="M-3000 640 L-200 640 Q60 590 220 610 Q420 630 620 622 L3400 622 L3400 1000 L-3000 1000Z" fill={C.cream} />
      <path d="M-3000 668 L-200 668 Q80 628 260 646 Q440 662 620 650 L3400 650" fill="none" stroke={C.snowShade} strokeWidth="4" strokeLinecap="round" />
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
        {/* 門（深綠）：往屋內打開，所以打開後只剩左邊一條 */}
        <g ref={doorRef}>
          <rect x="-15" y="-52" width="30" height="52" rx="1" fill={C.pine} />
          <path d="M-15 -36h30M-15 -18h30" stroke="#22382c" strokeWidth="1.4" />
          <circle cx="9" cy="-24" r="1.9" fill={C.mustard} />
        </g>
        {/* 人：紅格紋大衣、條紋圍巾、紅臉頰。一開始站在門裡（比門矮），之後走到門前的雪地上 */}
        <g ref={personRef} opacity="0" data-rough="0.35">
          <ellipse cx="0" cy="1.5" rx="13" ry="2.6" fill={C.snowShade} opacity="0.8" />
          <g transform="scale(0.8)">
            {/* 靴子、腿 */}
            <path d="M-6 -6 V-1 M5 -6 V-1" stroke={C.ink} strokeWidth="3.4" />
            <ellipse cx="-6.5" cy="0" rx="3.6" ry="2" fill={C.ink} />
            <ellipse cx="5.5" cy="0" rx="3.6" ry="2" fill={C.ink} />
            {/* 大衣 */}
            <path d="M-8 -30 Q-10 -18 -13 -7 Q0 -3 13 -7 Q10 -18 8 -30 Q0 -33 -8 -30Z" fill="url(#plaid-red)" stroke={C.redDark} strokeWidth="1" />
            <path d="M0 -29 V-6" stroke={C.redDark} strokeWidth="0.8" />
            {/* 左手（垂著） */}
            <path d="M-8 -27 Q-12 -19 -12.5 -13" stroke={C.redDark} strokeWidth="4.6" strokeLinecap="round" fill="none" />
            <circle cx="-12.6" cy="-11.6" r="2.6" fill={C.red} />
            {/* 頭：暖棕色亂翹短髮、綠色聖誕帽（帽尖垂到右邊）、鹿角從帽子後面露出、粉紅大眼睛、紅臉頰 */}
            <g stroke={ANTLER} strokeWidth="1.9" strokeLinecap="round" fill="none">
              <path d="M-7.8 -47 Q-10.8 -52 -10.4 -58 M-10.2 -53.4 Q-13.8 -54.6 -15 -58 M-10.5 -56 Q-8.4 -59.6 -9.2 -62.4" />
              <path d="M7.8 -47 Q10.8 -51.6 10.6 -56.6 M10.4 -52.4 Q13.8 -53.6 14.8 -56.6" />
            </g>
            <path d="M-9.8 -36 Q-11.5 -44 -7 -48 Q-3 -51.5 1.5 -50.5 Q7 -50 9.8 -45 Q11.5 -40.5 10 -35.5 Q9.6 -33 8.2 -35.5 L6.5 -39 L-6.5 -39 L-8.2 -35.5 Q-9.4 -33 -9.8 -36Z" fill={HAIR} />
            <path d="M-10.5 -37 Q-13.6 -35 -12.6 -31 Q-10.4 -32.6 -9.2 -35Z M10.5 -37 Q13.6 -35 12.6 -31 Q10.4 -32.6 9.2 -35Z" fill={HAIR} />
            <circle cx="0" cy="-38.2" r="7.6" fill={C.skin} />
            <path d="M-7.8 -39.5 Q-8.4 -46.5 -2 -48 Q3 -49.5 7.5 -44.5 Q8.5 -41.5 7.6 -39 Q6.2 -43.5 2.2 -43 Q0.4 -40.5 -0.6 -38 Q-1.8 -42.5 -4.8 -41.5 Q-6.4 -40.6 -7.8 -39.5Z" fill={HAIR} />
            <path d="M-8.8 -47.2 Q-9.2 -55.4 -1.5 -58 Q5.5 -60.4 12.6 -56 Q7.5 -53 5.4 -48Z" fill={C.olive} />
            <path d="M-9.6 -45.4 Q-2 -49 5.8 -47.8" stroke="#fbf8f2" strokeWidth="3.2" strokeLinecap="round" fill="none" />
            <circle cx="13.4" cy="-56.6" r="2.9" fill="#fbf8f2" />
            <circle cx="-6.4" cy="-34.2" r="2" fill="#f6b8c4" />
            <circle cx="6.4" cy="-34.2" r="2" fill="#f6b8c4" />
            <ellipse cx="-3.2" cy="-38.4" rx="2.1" ry="2.6" fill="#ec8da3" stroke={HAIR_DARK} strokeWidth="0.6" />
            <ellipse cx="3.4" cy="-38.4" rx="2.1" ry="2.6" fill="#ec8da3" stroke={HAIR_DARK} strokeWidth="0.6" />
            <path d="M-5.4 -40.2 Q-3.2 -42 -1 -40.2 M1.2 -40.2 Q3.4 -42 5.6 -40.2" stroke={HAIR_DARK} strokeWidth="1.1" fill="none" strokeLinecap="round" />
            <circle cx="-3.9" cy="-39.2" r="0.8" fill="#fff" />
            <circle cx="2.7" cy="-39.2" r="0.8" fill="#fff" />
            <path d="M-1.9 -34 Q0.2 -31.6 2.3 -34 Q0.2 -33.4 -1.9 -34Z" fill="#a55a5a" />
            {/* 圍巾 */}
            <path d="M-8 -32 Q0 -27.5 8 -32 L8.4 -28.6 Q0 -24 -8.4 -28.6Z" fill="url(#stripe)" />
            <path d="M3.5 -28 L4.5 -18 L8 -18.6 L7 -28.5Z" fill="url(#stripe)" />
            {/* 右手（招手） */}
            <g ref={armRef}>
              <path d="M7.5 -27 Q12.5 -32 15 -39" stroke={C.redDark} strokeWidth="4.6" strokeLinecap="round" fill="none" />
              <circle cx="15.6" cy="-41" r="2.7" fill={C.red} />
            </g>
          </g>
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

function Mailbox({ lidRef, lidFaceRef, letterRef, lockRef, shackleRef }) {
  // 正面看的信箱：拱形箱身，中間是投信口（蓋子以底邊為軸往前翻下來），信從投信口朝鏡頭飛出來
  const arch = (w, top, bottom = -68) => `M${-w} ${bottom} L${-w} ${top + w * 0.75} Q${-w} ${top} 0 ${top} Q${w} ${top} ${w} ${top + w * 0.75} L${w} ${bottom}Z`
  return (
    <>
      <path d="M-3000 790 L-200 790 Q150 700 620 760 L3400 760 L3400 1100 L-3000 1100Z" fill={C.cream} />
      <path d="M180 770 Q300 740 440 760" stroke={C.snowShade} strokeWidth="4" fill="none" strokeLinecap="round" />
      <g transform="translate(318 735)">
        {/* 木柱＋底下的雪堆 */}
        <rect x="-5" y="-70" width="10" height="74" fill={C.woodDark} />
        <path d="M-5 -60h10M-5 -40h10M-5 -20h10" stroke={C.wood} strokeWidth="1" />
        <path d="M-18 3 Q-10 -6 0 -3 Q10 -7 18 3 Q0 8 -18 3Z" fill={C.cream} />
        {/* 旗子（右側，立起來＝有信） */}
        <rect x="31" y="-104" width="3.4" height="30" rx="1" fill={C.woodDark} />
        <path d="M34 -104 L48 -100 L34 -95Z" fill={C.mustard} />
        {/* 箱身 */}
        <path d={arch(31, -122)} fill={C.red} stroke={C.redDark} strokeWidth="1.6" />
        <path d={arch(27, -117, -72)} fill="none" stroke={C.mustard} strokeWidth="1" strokeDasharray="2.5 2.5" opacity="0.9" />
        <rect x="-32" y="-72" width="64" height="5" rx="1.5" fill={C.redDark} />
        {[[-25, -80], [25, -80], [-24, -103], [24, -103]].map(([x, y], i) => (
          <path key={i} transform={`translate(${x} ${y}) scale(0.55)`} d="M0 -6l1.8 3.8 4.2 0.6-3 3 0.7 4.2-3.7-2-3.7 2 0.7-4.2-3-3 4.2-0.6z" fill={C.mustard} />
        ))}
        {/* 投信口（裡面暗暗的） */}
        <path d={arch(18, -108, -76)} fill="#3a1f2a" />
        {/* 前蓋 */}
        <g ref={lidRef}>
          <path ref={lidFaceRef} d={arch(18.5, -109, -76)} fill={C.redDark} />
          <path d="M-8 -96 h16" stroke={C.mustard} strokeWidth="2" strokeLinecap="round" />
        </g>
        {/* 掛鎖：輸入正確密碼才會打開 */}
        <g ref={lockRef} data-rough="0.4">
          <path ref={shackleRef} d="M-4.5 -84 V-89 A4.5 4.5 0 0 1 4.5 -89 V-84" fill="none" stroke="#9a8a6a" strokeWidth="2.2" />
          <rect x="-7" y="-85" width="14" height="11" rx="2" fill={C.mustard} stroke="#b07f22" strokeWidth="1" />
          <circle cx="0" cy="-80.5" r="1.6" fill={C.ink} />
          <path d="M0 -80 V-77" stroke={C.ink} strokeWidth="1.2" />
        </g>
        {/* 雪帽 */}
        <path d="M-29 -110 Q-24 -128 0 -128.5 Q24 -128 29 -110 Q24 -108 19 -112.5 Q12 -107 5 -112.5 Q-3 -107 -10 -112.5 Q-18 -107 -23 -112.5 Q-26 -109 -29 -110Z" fill={C.cream} />
        {/* 信：從投信口飛出來 */}
        <g ref={letterRef} opacity="0">
          <rect x="-22" y="-103" width="44" height="29" rx="2" fill="url(#plaid-green)" />
          <rect x="-18.5" y="-99.5" width="37" height="22" rx="1" fill={C.cream} />
          <path d="M-18.5 -99.5 L0 -86 L18.5 -99.5" fill="none" stroke={C.creamShade} strokeWidth="1.2" />
          <circle cx="0" cy="-86.5" r="4.4" fill={C.red} />
          <circle cx="0" cy="-86.5" r="2.4" fill="none" stroke={C.redDark} strokeWidth="0.8" />
        </g>
      </g>
    </>
  )
}

// 鏡頭：zoom（倍率）＋ 對準的點（世界座標，指的是深度 1 那層的點，會被放到畫面正中央）
const SHOTS = {
  wide: { zoom: 1, x: 200, y: 430 },
  cabin: { zoom: 2.3, x: 200, y: 560 },
  door: { zoom: 3.4, x: 203, y: 585 },
}

// 把「某一層（深度 d）上的點 p」放到「畫面上的位置 s」，反推鏡頭要對準哪裡。
// 用在信箱：信箱在比較近的那層，而且要放在畫面上半部（下半部是密碼吊牌）。
// s 用「可見範圍」來算，所以電腦寬螢幕（舞台上下被裁掉很多）也會對準。
function shotFor({ zoom, d, px, py, screenX = 0.5, screenY = 0.5 }) {
  const stageH = window.innerHeight
  const stageW = stageH / 2
  const visH = (H * window.innerHeight) / stageH
  const visW = (W * window.innerWidth) / stageW
  const sx = W / 2 + (screenX - 0.5) * visW
  const sy = H / 2 + (screenY - 0.5) * visH
  const z = 1 + (zoom - 1) * d
  const solve = (p, s, c0) => (s - p * z - c0 * d) / (1 - z - d)
  return { zoom, x: solve(px, sx, W / 2), y: solve(py, sy, H / 2) }
}


// 用密碼解開那封信（和正式網站同一套加密）
async function openLetter(pw) {
  if (!PASSWORD_PATTERN.test(pw)) return { result: 'wrong' }
  try {
    const { id, key } = await deriveFromPassword(pw)
    const res = await fetch(`letters/${id}.json`, { cache: 'no-store' })
    if (res.status === 404) return { result: 'wrong' }
    if (!res.ok) return { result: 'error' }
    let file
    try { file = await res.json() } catch { return { result: 'wrong' } }
    return { result: 'ok', id, letter: await decryptJson(key, file) }
  } catch {
    return { result: 'error' }
  }
}

export default function ProtoB({ skipped, onReplay, onIntroEnd }) {
  // intro（開場動畫）→ lock（停在信箱等密碼）→ opening（開鎖、信飛出來）→ unbox（互動拆信）
  const [phase, setPhase] = useState('intro')
  const [letter, setLetter] = useState(null)
  const [letterId, setLetterId] = useState('')
  const layers = useRef([])
  const fadeRef = useRef()
  const doorRef = useRef()
  const personRef = useRef()
  const armRef = useRef()
  const lidRef = useRef()
  const lidFaceRef = useRef()
  const letterRef = useRef()
  const lockRef = useRef()
  const shackleRef = useRef()
  const tlRef = useRef()
  const applyRef = useRef()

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
    applyRef.current = apply
    const to = (shot, vars) => ({ ...shot, onUpdate: apply, ...vars })
    // 轉軸：以各自的外框計算（0% = 左/上，100% = 右/下）
    gsap.set(doorRef.current, { transformOrigin: '0% 50%' })
    gsap.set(armRef.current, { transformOrigin: '0% 100%' })
    gsap.set(lidRef.current, { transformOrigin: '50% 100%' })
    gsap.set(personRef.current, { transformOrigin: '50% 100%' })
    gsap.set(letterRef.current, { transformOrigin: '50% 50%' })
    gsap.set(lockRef.current, { transformOrigin: '50% 0%' })

    const tl = gsap.timeline({ delay: 0.4, onComplete: () => setPhase('unbox') })
    tlRef.current = tl
    tl.to(cam, to(SHOTS.cabin, { duration: 5, ease: 'power2.inOut' }))
      .to(cam, to(SHOTS.door, { duration: 1.8, ease: 'power1.inOut' }))
      // 門往屋內打開
      .to(doorRef.current, { scaleX: 0.16, duration: 0.9, ease: 'power2.out' }, '-=0.5')
      .to(personRef.current, { opacity: 1, duration: 0.3 }, '<0.2')
      // 從門裡走到門前雪地（越近越大）
      .fromTo(personRef.current, { scale: 0.9, y: -1 }, { scale: 1.3, y: 14, duration: 1.5, ease: 'power1.inOut' }, '<')
      .to(armRef.current, { rotation: -35, duration: 0.28, yoyo: true, repeat: 7, ease: 'sine.inOut' })
      .to(cam, to(SHOTS.cabin, { duration: 1.6, ease: 'power1.inOut' }), '<')
      .to(cam, to(shotFor({ zoom: 2.4, d: 1.25, px: 318, py: 640, screenY: 0.33 }), { duration: 2.4, ease: 'power2.inOut' }), '+=0.2')
      // 停在信箱，等密碼
      .addLabel('lock')
      .call(() => setPhase('lock'))
      .addPause()
      // 掛鎖打開、掉下去
      .to(shackleRef.current, { y: -4, duration: 0.25, ease: 'back.out(3)' })
      .to(lockRef.current, { y: 40, rotation: 25, opacity: 0, duration: 0.6, ease: 'power2.in' }, '+=0.15')
      // 信箱蓋往前翻下來（翻到一半換成內側的顏色）
      .to(lidRef.current, { scaleY: 0, duration: 0.3, ease: 'power1.in' }, '-=0.2')
      .set(lidFaceRef.current, { attr: { fill: C.red } })
      .to(lidRef.current, { scaleY: -0.45, duration: 0.4, ease: 'back.out(2)' })
      // 信從投信口飛出來
      .set(letterRef.current, { opacity: 1, scale: 0.3 })
      .to(letterRef.current, { scale: 1, y: -58, rotation: -5, duration: 1.5, ease: 'power2.out' })
      .to(cam, to(shotFor({ zoom: 3.2, d: 1.25, px: 318, py: 588, screenY: 0.45 }), { duration: 1.8, ease: 'power2.inOut' }), '<0.2')
      .to(fadeRef.current, { opacity: 1, duration: 0.8, ease: 'power1.in' }, '-=0.4')
    return () => tl.kill()
  }, [])

  // 跳過：直接跳到信箱（還是要輸入密碼）
  useEffect(() => {
    if (skipped && phase === 'intro') {
      tlRef.current?.seek('lock').pause()
      applyRef.current?.() // 跳轉時 GSAP 不會呼叫 onUpdate，自己套用一次鏡頭
      setPhase('lock')
    }
  }, [skipped, phase])

  useEffect(() => {
    if (phase === 'lock') onIntroEnd?.()
  }, [phase, onIntroEnd])

  async function unlock(pw) {
    const { result, letter, id } = await openLetter(pw)
    if (result !== 'ok') return result
    setLetter(letter)
    setLetterId(id)
    track(id, 'opened')
    setPhase('opening')
    tlRef.current?.play()
    return 'ok'
  }

  const L = (i) => (el) => (layers.current[i] = el)

  return (
    <div className="pb-root">
      <Defs />
      {phase !== 'unbox' ? (
        <>
          <div className="pb-stage">
            <Layer depth={0.06} layerRef={L(0)}><Sky /></Layer>
            <Layer depth={0.25} layerRef={L(1)} tile><Mountains /></Layer>
            <SnowLayer n={50} size={2} speed={14} seed={3} />
            <Layer depth={0.55} layerRef={L(2)} tile><Forest /></Layer>
            <Layer depth={1} layerRef={L(3)}>
              <Cabin doorRef={doorRef} personRef={personRef} armRef={armRef} />
            </Layer>
            <SnowLayer n={40} size={4.5} speed={9} seed={11} />
            <Layer depth={1.25} layerRef={L(4)}>
              <Mailbox lidRef={lidRef} lidFaceRef={lidFaceRef} letterRef={letterRef} lockRef={lockRef} shackleRef={shackleRef} />
            </Layer>
            <SnowLayer n={14} size={14} speed={6} seed={23} blur={0.6} flake />
          </div>
          {/* 紙紋：整張畫面蓋一層，不跟鏡頭動 */}
          <div className="pb-paper" />
          {phase === 'lock' && <LockTag onUnlock={unlock} />}
          <div ref={fadeRef} className="proto-fade" />
        </>
      ) : (
        <Unbox letter={letter} letterId={letterId} onReplay={onReplay} />
      )}
    </div>
  )
}
