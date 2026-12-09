// 小屋裡面的背景畫：寬 1000 × 高 800，手機上可以左右滑看全部。
// 左邊整片牆留給畫框，中間是聖誕樹，右邊是壁爐（襪子掛在壁爐檯），地板上放禮物。
import { useLayoutEffect, useRef } from 'react'
import { C } from './paint.jsx'
import { roughen } from './roughen.js'

export const ROOM_W = 1000
export const ROOM_H = 800

const BULB = [C.mustard, '#3f8a86', C.cream, '#e8786a']

export default function RoomArt() {
  const ref = useRef()
  useLayoutEffect(() => roughen(ref.current, { amp: 1.3 }), [])
  const tiers = [[0, 92, 70], [-66, 74, 60], [-124, 55, 50], [-172, 34, 44]]
  return (
    <svg ref={ref} className="rm-art" viewBox={`0 0 ${ROOM_W} ${ROOM_H}`} preserveAspectRatio="xMidYMid meet">
      {/* 牆 */}
      <rect data-smooth x="-600" y="-600" width="2200" height="1240" fill={C.wood} />
      {Array.from({ length: 14 }, (_, i) => (
        <path key={i} d={`M-600 ${40 + i * 46} Q500 ${44 + i * 46} 1600 ${40 + i * 46}`} stroke={C.woodDark} strokeWidth="2" fill="none" />
      ))}
      {/* 地板 */}
      <rect data-smooth x="-600" y="628" width="2200" height="400" fill={C.woodDark} />
      <path d="M-600 628 H1600" stroke="#4a2619" strokeWidth="5" />
      {[0, 1, 2, 3].map((i) => <path key={i} d={`M-600 ${672 + i * 44} H1600`} stroke="#4a2619" strokeWidth="2" />)}
      {Array.from({ length: 11 }, (_, i) => <path key={i} d={`M${-40 + i * 110} 628 L${-120 + i * 130} 828`} stroke="#4a2619" strokeWidth="1.6" />)}

      {/* 窗：外面是雪夜 */}
      <g transform="translate(336 150)">
        <rect width="128" height="186" fill={C.night1} />
        <path d="M86 32 A20 20 0 1 0 96 64 A15 15 0 1 1 86 32Z" fill="#f3e3b5" />
        {[[24, 50], [50, 112], [98, 124], [74, 160], [18, 148], [110, 88], [60, 30]].map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r="2.6" fill={C.cream} />
        ))}
        <path d="M0 170 Q32 154 64 166 Q98 152 128 168 V186 H0Z" fill={C.cream} />
        <path d="M64 0 V186 M0 93 H128" stroke={C.woodDark} strokeWidth="6" />
        <rect x="-7" y="-7" width="142" height="200" fill="none" stroke={C.woodDark} strokeWidth="11" />
        <path d="M-12 -10 Q10 86 -5 196 L32 196 Q17 86 34 -10Z M140 -10 Q118 86 133 196 L96 196 Q111 86 94 -10Z" fill="url(#plaid-red)" />
      </g>

      {/* 壁爐 */}
      <g transform="translate(706 352)">
        <rect width="180" height="276" fill={C.redDark} />
        {Array.from({ length: 9 }, (_, i) => <path key={i} d={`M0 ${i * 32 + 12} H180`} stroke="#6a2024" strokeWidth="1.6" />)}
        {Array.from({ length: 9 }, (_, i) => <path key={i} d={`M${i % 2 ? 45 : 90} ${i * 32 + 12} V${i * 32 + 44}`} stroke="#6a2024" strokeWidth="1.6" />)}
        {/* 壁爐檯（襪子掛這裡） */}
        <rect x="-16" y="-18" width="212" height="24" rx="3" fill={C.woodDark} />
        <rect x="-16" y="4" width="212" height="7" rx="3" fill="#4a2619" />
        {/* 爐口與火 */}
        <path d="M36 276 V196 Q36 152 90 152 Q144 152 144 196 V276Z" fill="#2b1a1c" />
        <g className="rm-fire" data-smooth>
          <path d="M62 276 Q52 224 84 196 Q80 234 100 212 Q124 240 118 276Z" fill={C.mustard} />
          <path d="M76 276 Q72 240 90 226 Q100 250 106 276Z" fill="#e8786a" />
        </g>
        <ellipse cx="90" cy="276" rx="66" ry="10" fill="#f6cf73" opacity="0.25" />
      </g>

      {/* 聖誕樹（上面的吊飾都是朋友掛的，這裡只畫樹和燈） */}
      <g transform="translate(540 626)">
        <rect x="-13" y="-10" width="26" height="34" fill={C.woodDark} />
        <path d="M-34 24 Q0 12 34 24 Q0 34 -34 24Z" fill="#6a3826" />
        {tiers.map(([y, w, h], i) => (
          <path
            key={i}
            d={`M0 ${y - h - 26} Q${-w * 0.5} ${y - h * 0.4} ${-w} ${y} Q0 ${y + 12} ${w} ${y} Q${w * 0.5} ${y - h * 0.4} 0 ${y - h - 26}Z`}
            fill={i % 2 ? C.oliveDark : C.olive}
          />
        ))}
        <path d="M0 -244 l9 18 20 3-14 14 3 20-18-10-18 10 3-20-14-14 20-3z" fill={C.mustard} stroke="#b07f22" strokeWidth="1.6" />
        {/* 燈串 */}
        <path d="M-64 -16 Q0 10 62 -22 M-54 -86 Q0 -62 52 -94 M-40 -152 Q0 -134 36 -160" stroke={C.ink} strokeWidth="1.2" fill="none" />
        {[[-58, -14], [-26, 0], [10, 2], [44, -12], [-48, -84], [-16, -70], [18, -72], [46, -90], [-34, -150], [-6, -138], [24, -150]].map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r="5" fill={BULB[i % 4]} className="pb-bulb" style={{ animationDelay: `${(i % 4) * 0.35}s` }} />
        ))}
      </g>

      {/* 地毯 */}
      <ellipse cx="520" cy="664" rx="262" ry="46" fill="url(#plaid-red)" stroke={C.redDark} strokeWidth="2" />

      {/* 左邊牆的掛鉤（畫框掛這裡） */}
      {[[96, 250], [196, 300], [136, 400]].map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r="3" fill="#4a2619" opacity="0.5" />
      ))}

      {/* 天花板燈串 */}
      <path d="M-20 44 Q250 96 520 44 Q790 -8 1020 44" stroke={C.ink} strokeWidth="1.4" fill="none" />
      {Array.from({ length: 16 }, (_, i) => {
        const x = 20 + i * 64
        const y = 44 + Math.sin(i * 0.5 - 0.3) * 30 + 14
        return <circle key={i} cx={x} cy={y} r="5.5" fill={BULB[i % 4]} className="pb-bulb" style={{ animationDelay: `${(i % 4) * 0.3}s` }} />
      })}
    </svg>
  )
}
