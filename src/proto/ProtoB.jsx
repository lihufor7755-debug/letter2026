// 【暫時】開場試做 B：2.5D 插畫視差（SVG 圖層 + GSAP）
// 每一層有自己的「深度」，鏡頭推近時，近的層放大、移動得比遠的層多，就會有立體感。
// 故事和 A 一樣：雪夜遠景 → 推近小屋 → 門打開、有人出來招手 → 轉向信箱 → 信浮出來 → 淡出
import { useEffect, useMemo, useRef } from 'react'
import gsap from 'gsap'

// 世界座標：400 × 800（直式）。舞台固定 1:2，蓋滿螢幕。
const W = 400
const H = 800

function Layer({ depth, children, layerRef }) {
  return (
    <div className="pb-layer" data-depth={depth} ref={layerRef}>
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid meet" overflow="visible">{children}</svg>
    </div>
  )
}

function rng(seed) {
  let s = seed
  return () => ((s = (s * 16807) % 2147483647) / 2147483647)
}

function Sky() {
  const stars = useMemo(() => {
    const r = rng(7)
    return Array.from({ length: 90 }, () => ({ x: r() * W, y: r() * 430, s: 0.4 + r() * 1.3, d: r() * 3 }))
  }, [])
  return (
    <>
      <defs>
        <linearGradient id="pb-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#070d26" />
          <stop offset="0.55" stopColor="#1a2a5e" />
          <stop offset="1" stopColor="#3d4f8f" />
        </linearGradient>
        <radialGradient id="pb-moon-glow">
          <stop offset="0" stopColor="#fff3cf" stopOpacity="0.55" />
          <stop offset="1" stopColor="#fff3cf" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect x="-200" y="-200" width={W + 400} height={H + 400} fill="url(#pb-sky)" />
      {stars.map((st, i) => (
        <circle key={i} className="pb-twinkle" style={{ animationDelay: `${st.d}s` }} cx={st.x} cy={st.y} r={st.s} fill="#fff6d8" />
      ))}
      <circle cx="300" cy="140" r="70" fill="url(#pb-moon-glow)" />
      <circle cx="300" cy="140" r="26" fill="#fff3cf" />
      <circle cx="290" cy="132" r="5" fill="#efe0b6" />
      <circle cx="309" cy="150" r="3.5" fill="#efe0b6" />
    </>
  )
}

function Mountains() {
  return (
    <>
      <path d="M-200 520 L-40 400 L60 470 L150 380 L260 480 L340 410 L460 500 L600 440 L600 1000 L-200 1000Z" fill="#2c3c78" />
      <path d="M150 380 L128 400 L142 398 L152 408 L165 396 L172 400Z M340 410 L322 425 L336 424 L346 432 L356 422Z" fill="#c9d6ff" opacity="0.8" />
      <path d="M-200 560 L-20 470 L100 530 L220 460 L330 540 L460 480 L600 540 L600 1000 L-200 1000Z" fill="#3a4c8c" />
    </>
  )
}

function Pine({ x, y, s = 1, c = '#1f4a4a' }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <rect x="-3" y="-6" width="6" height="12" fill="#3b2a22" />
      <path d="M0 -70 L-26 -20 L-14 -22 L-32 4 L32 4 L14 -22 L26 -20Z" fill={c} />
      <path d="M0 -70 L-12 -47 L-4 -50 L0 -44 L5 -50 L12 -47Z M-26 -20 L-14 -22 L-20 -15Z M26 -20 L14 -22 L20 -15Z M-32 4 L-20 -2 L-12 4Z M32 4 L20 -2 L12 4Z" fill="#eef3ff" />
    </g>
  )
}

function Forest() {
  const trees = [
    [-60, 580, 1.1], [10, 560, 0.8], [60, 575, 1.0], [330, 565, 0.9], [380, 580, 1.15], [450, 570, 1.0],
    [110, 555, 0.6], [290, 552, 0.65], [-120, 590, 1.2],
  ]
  return (
    <>
      <path d="M-200 590 Q100 540 400 575 T700 580 L700 1000 L-200 1000Z" fill="#9fb0e6" />
      {trees.map(([x, y, s], i) => <Pine key={i} x={x} y={y} s={s} c={i % 2 ? '#1b4444' : '#24555a'} />)}
    </>
  )
}

function Cabin({ doorRef, personRef, armRef }) {
  return (
    <>
      {/* 雪地 */}
      <path d="M-200 640 Q60 590 220 610 T620 625 L620 1000 L-200 1000Z" fill="#e7eeff" />
      <path d="M-200 660 Q80 620 260 640 T620 650" fill="none" stroke="#c6d3f5" strokeWidth="3" />
      {/* 煙 */}
      {[0, 1, 2, 3].map((i) => (
        <circle key={i} className="pb-smoke" style={{ animationDelay: `${i * 0.9}s` }} cx="247" cy="490" r="7" fill="#c9d3ef" />
      ))}
      <g transform="translate(200 620)">
        {/* 煙囪 */}
        <rect x="38" y="-128" width="18" height="40" fill="#7a4a3a" />
        <rect x="35" y="-132" width="24" height="8" rx="3" fill="#f3f7ff" />
        {/* 牆 */}
        <rect x="-70" y="-75" width="140" height="75" fill="#8a5236" />
        {[-60, -45, -30, -15].map((y) => <line key={y} x1="-70" x2="70" y1={y} y2={y} stroke="#6e3f29" strokeWidth="2" />)}
        {/* 門洞（裡面是暖光） */}
        <rect x="-15" y="-52" width="30" height="52" fill="#ffc46e" />
        {/* 人：一開始站在門裡 */}
        <g ref={personRef} opacity="0">
          <path d="M-11 0 L-9 -26 Q0 -32 9 -26 L11 0Z" fill="#c8323a" />
          <rect x="-9" y="-28" width="18" height="4" fill="#f3f7ff" />
          <circle cx="0" cy="-35" r="8" fill="#f3c9a4" />
          <path d="M-9 -37 Q0 -52 9 -37Z" fill="#2f6b4f" />
          <circle cx="6" cy="-49" r="3" fill="#f3f7ff" />
          <circle cx="-3" cy="-35" r="1" fill="#3b2a22" />
          <circle cx="3" cy="-35" r="1" fill="#3b2a22" />
          <path d="M-2.5 -31.5 Q0 -29.5 2.5 -31.5" stroke="#3b2a22" strokeWidth="0.8" fill="none" />
          <path d="M-9 -22 L-14 -8" stroke="#c8323a" strokeWidth="5" strokeLinecap="round" />
          <g ref={armRef}>
            <path d="M9 -22 L18 -34" stroke="#c8323a" strokeWidth="5" strokeLinecap="round" />
            <circle cx="19" cy="-36" r="3" fill="#f3c9a4" />
          </g>
        </g>
        {/* 門（以左邊為軸打開） */}
        <g ref={doorRef}>
          <rect x="-15" y="-52" width="30" height="52" fill="#5b3424" />
          <rect x="-11" y="-47" width="22" height="18" fill="none" stroke="#3f2218" strokeWidth="2" />
          <circle cx="9" cy="-24" r="2" fill="#f6c66b" />
        </g>
        {/* 窗 */}
        {[-48, 48].map((x) => (
          <g key={x} transform={`translate(${x} -45)`}>
            <rect x="-14" y="-12" width="28" height="24" fill="#ffc46e" className="pb-window" />
            <path d="M0 -12 V12 M-14 0 H14" stroke="#5b3424" strokeWidth="2.5" />
            <rect x="-16" y="-14" width="32" height="28" fill="none" stroke="#5b3424" strokeWidth="3" />
            <rect x="-17" y="12" width="34" height="5" rx="2" fill="#f3f7ff" />
          </g>
        ))}
        {/* 花圈 */}
        <circle cx="0" cy="-62" r="7" fill="none" stroke="#2f6b4f" strokeWidth="4" />
        <circle cx="0" cy="-56" r="2" fill="#c8323a" />
        {/* 屋頂 */}
        <path d="M-88 -70 L0 -130 L88 -70Z" fill="#5b3424" />
        <path d="M-92 -68 Q-90 -76 -84 -76 L0 -134 L84 -76 Q90 -76 92 -68 Q80 -62 70 -68 Q58 -60 46 -68 Q30 -60 16 -68 Q0 -60 -14 -68 Q-30 -60 -44 -68 Q-58 -60 -70 -68 Q-82 -62 -92 -68Z" fill="#f3f7ff" />
        {/* 門口小燈 */}
        <circle cx="-26" cy="-46" r="16" fill="#ffd27a" opacity="0.25" />
        <rect x="-29" y="-52" width="6" height="9" rx="2" fill="#ffd27a" />
      </g>
      {/* 雪人 */}
      <g transform="translate(92 640)">
        <circle cx="0" cy="-12" r="14" fill="#f3f7ff" />
        <circle cx="0" cy="-33" r="10" fill="#f3f7ff" />
        <path d="M0 -33 L9 -31 L0 -30Z" fill="#f29a3a" />
        <circle cx="-3" cy="-36" r="1.2" fill="#3b2a22" />
        <circle cx="3" cy="-36" r="1.2" fill="#3b2a22" />
        <rect x="-10" y="-26" width="20" height="4" fill="#c8323a" />
      </g>
    </>
  )
}

function Mailbox({ lidRef, letterRef }) {
  return (
    <>
      <path d="M-200 790 Q150 700 620 760 L620 1100 L-200 1100Z" fill="#f3f7ff" />
      <g transform="translate(318 735)">
        <rect x="-5" y="-70" width="10" height="75" fill="#5b3424" />
        {/* 信：藏在箱子後面 */}
        <g ref={letterRef} opacity="0">
          <rect x="-26" y="-109" width="52" height="34" rx="2" fill="#fff8ec" stroke="#e6d6b8" />
          <path d="M-26 -109 L0 -88 L26 -109" fill="#f1e4cc" stroke="#e6d6b8" />
          <circle cx="0" cy="-89" r="5" fill="#b3263a" />
        </g>
        {/* 箱身 */}
        <path d="M-30 -70 L-30 -100 Q-30 -122 0 -122 Q30 -122 30 -100 L30 -70Z" fill="#c8323a" />
        <path d="M-30 -102 Q-30 -126 0 -126 Q30 -126 30 -102 Q20 -108 8 -104 Q0 -110 -10 -104 Q-20 -108 -30 -102Z" fill="#f3f7ff" />
        {/* 旗子 */}
        <rect x="30" y="-108" width="4" height="30" fill="#f6c66b" />
        <rect x="30" y="-108" width="16" height="10" fill="#f6c66b" />
        {/* 前蓋（以底邊為軸往下翻） */}
        <g ref={lidRef}>
          <path d="M-22 -70 L-22 -98 Q-22 -114 0 -114 Q22 -114 22 -98 L22 -70Z" fill="#a8262e" />
          <circle cx="0" cy="-90" r="3" fill="#f6c66b" />
        </g>
      </g>
    </>
  )
}

function SnowLayer({ n, size, speed, seed, blur = 0 }) {
  const flakes = useMemo(() => {
    const r = rng(seed)
    return Array.from({ length: n }, () => ({ l: r() * 100, d: -r() * speed, x: (r() - 0.5) * 40, o: 0.5 + r() * 0.5 }))
  }, [n, speed, seed])
  return (
    <div className="pb-snow" style={{ filter: blur ? `blur(${blur}px)` : undefined }}>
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
      <div className="pb-stage">
        <Layer depth={0.06} layerRef={L(0)}><Sky /></Layer>
        <Layer depth={0.25} layerRef={L(1)}><Mountains /></Layer>
        <SnowLayer n={50} size={2} speed={14} seed={3} />
        <Layer depth={0.55} layerRef={L(2)}><Forest /></Layer>
        <Layer depth={1} layerRef={L(3)}>
          <Cabin doorRef={doorRef} personRef={personRef} armRef={armRef} />
        </Layer>
        <SnowLayer n={40} size={4} speed={9} seed={11} />
        <Layer depth={1.25} layerRef={L(4)}><Mailbox lidRef={lidRef} letterRef={letterRef} /></Layer>
        <SnowLayer n={14} size={9} speed={6} seed={23} blur={1.5} />
      </div>
      <div ref={fadeRef} className="proto-fade" />
    </div>
  )
}
