// 共用畫風：配色、手繪濾鏡、圖樣、雪花。開場動畫和拆信畫面都用這裡，畫風才會一致。
import { useMemo } from 'react'

// 配色（參考復古聖誕插畫：深藍夜、橄欖綠、磚紅、芥末黃、奶油白）
export const C = {
  night0: '#16244f', night1: '#23386f', night2: '#3d5590',
  cream: '#f4ecdc', creamShade: '#d9d6e4', snowShade: '#b9c2dc',
  mtn1: '#2f4278', mtn2: '#41598f',
  olive: '#55683c', oliveDark: '#3d4f30', pine: '#2f4a3a',
  red: '#b8393a', redDark: '#8e2a2e', mustard: '#e3aa3e', glow: '#f6cf73',
  wood: '#8a4e33', woodDark: '#6a3826', ink: '#2b2230', skin: '#f2c9a8', cheek: '#e8786a',
}


// 共用的濾鏡與圖樣（放在一個看不見的 svg 裡，其他 svg 用 url(#id) 引用）
export function Defs() {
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


export function rng(seed) {
  let s = seed
  return () => ((s = (s * 16807) % 2147483647) / 2147483647)
}


// 手繪小雪花（米字）
export function Flake({ x, y, r, o = 1, cls }) {
  return (
    <g transform={`translate(${x} ${y})`} stroke={C.cream} strokeWidth={r * 0.28} strokeLinecap="round" opacity={o} className={cls}>
      <path d={`M${-r} 0H${r}M0 ${-r}V${r}M${-r * 0.7} ${-r * 0.7}L${r * 0.7} ${r * 0.7}M${-r * 0.7} ${r * 0.7}L${r * 0.7} ${-r * 0.7}`} />
    </g>
  )
}


export function SnowLayer({ n, size, speed, seed, blur = 0, flake = false }) {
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

