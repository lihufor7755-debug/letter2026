// 【暫時】互動拆信（試做）：點封蠟 → 信封蓋打開 → 用手指把信往上拉出來 → 摺起來的信紙 → 點一下攤開 → 一頁一頁翻
// 畫風和開場一樣（共用 paint.jsx 的配色、格紋、紙紋；roughen.js 的手繪邊）。
// 看完最後一頁 →「看完了，點我」→（有通關密語的人先答對）→ 小驚喜（Gift.jsx）→「收下」→ 走進小屋、回禮區（Room.jsx）。
// 內容是用密碼解開的那封信：有 Canva 卡片就放卡片圖，沒有就放文字信紙。
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { C, SnowLayer } from './paint.jsx'
import { roughen } from './roughen.js'
import Zoom from './Zoom.jsx'
import Gift from './Gift.jsx'
import EggGate from './EggGate.jsx'
import Room from './Room.jsx'
import { track } from '../lib/track.js'

// 信封座標（viewBox 0 0 300 420）
const ENV = { x: 20, y: 230, w: 260, h: 170 }
const FLAP_TIP = 335 // 封口三角形的尖端
const PAPER_W = 220 // 信封裡那張（摺好的）信紙的寬

// 每一頁的大小：放得進螢幕（直的、橫的卡片都可以），不用捲動
function fit(ratio) {
  const maxW = Math.min(window.innerWidth * 0.88, 420)
  const maxH = window.innerHeight * 0.64
  const w = Math.floor(Math.min(maxW, maxH / ratio))
  // 高度取 6 的倍數：三折、兩折的每一折都是整數像素，切片之間才不會有縫（小數像素在手機上會露出一條線）
  const h = Math.max(6, Math.round((w * ratio) / 6) * 6)
  return { w, h, ratio: h / w }
}

// 讀出每一頁的長寬比（Canva 卡片圖）；文字信只有一頁，用固定比例
function usePageSizes(letter) {
  const pages = letter?.pages || []
  const [ratios, setRatios] = useState(pages.length ? null : [1.45])
  useEffect(() => {
    if (!pages.length) return
    let alive = true
    Promise.all(
      pages.map(
        (p) =>
          new Promise((done) => {
            const img = new Image()
            img.onload = () => done(img.naturalHeight / img.naturalWidth || 1.45)
            img.onerror = () => done(1.45)
            img.src = p.dataUrl
          }),
      ),
    ).then((r) => alive && setRatios(r))
    return () => { alive = false }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [letter])
  return ratios && ratios.map(fit)
}

// 顯示用的圖：縮到螢幕實際需要的大小（不用 2000px 的原圖），摺信用的三折也預先裁成小圖。
// 原本三折各放一份完整大圖再做 3D 翻轉，iPhone 記憶體不夠會破圖。
function loadImg(src) {
  return new Promise((ok, fail) => {
    const im = new Image()
    im.onload = () => ok(im)
    im.onerror = fail
    im.src = src
  })
}
const toUrl = (canvas) =>
  new Promise((ok) => canvas.toBlob((b) => ok(b ? URL.createObjectURL(b) : canvas.toDataURL('image/jpeg', 0.9)), 'image/jpeg', 0.92))

async function prepare(dataUrl, size) {
  if (dataUrl.startsWith('data:image/gif')) return null // 動圖維持原檔
  const img = await loadImg(dataUrl)
  const dpr = Math.min(window.devicePixelRatio || 1, 2)
  const W = Math.max(1, Math.min(img.naturalWidth, Math.round(size.w * dpr)))
  const H = Math.round(W * size.ratio)
  const base = document.createElement('canvas')
  base.width = W
  base.height = H
  const g = base.getContext('2d')
  g.fillStyle = '#fff'
  g.fillRect(0, 0, W, H)
  g.drawImage(img, 0, 0, W, H)
  const out = { full: await toUrl(base), slices: {} }
  for (const n of [2, 3]) {
    out.slices[n] = []
    for (let k = 0; k < n; k++) {
      const sh = Math.round(H / n)
      const c = document.createElement('canvas')
      c.width = W
      c.height = sh
      c.getContext('2d').drawImage(base, 0, k * sh, W, sh, 0, 0, W, sh)
      out.slices[n].push(await toUrl(c))
    }
  }
  return out
}

function usePrepared(letter, sizes) {
  const pages = letter?.pages || []
  const [prep, setPrep] = useState(null)
  useEffect(() => {
    if (!sizes) return
    if (!pages.length) return setPrep([])
    let alive = true
    const made = []
    Promise.all(pages.map((p, i) => prepare(p.dataUrl, sizes[i]).catch(() => null))).then((r) => {
      r.forEach((x) => x && made.push(x))
      if (alive) setPrep(r)
    })
    return () => {
      alive = false
      for (const x of made) {
        URL.revokeObjectURL(x.full)
        Object.values(x.slices).flat().forEach((u) => URL.revokeObjectURL(u))
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [letter, !!sizes])
  return prep
}

// 一頁的內容
function Page({ letter, index, size, prep }) {
  const page = prep?.[index]?.full || letter?.pages?.[index]?.dataUrl
  if (page) return <img className="ub-page" src={page} alt="" draggable="false" style={{ width: size.w, height: size.h }} />
  return (
    <div className="ub-paper" style={{ width: size.w, height: size.h }}>
      <div className="ub-paper-top" />
      <div className="ub-paper-scroll">
        <p className="ub-paper-body">{letter?.letter || ''}</p>
        {letter?.signature && <p className="ub-sign">{letter.signature}</p>}
        {letter?.date && <p className="ub-date">{letter.date}</p>}
      </div>
    </div>
  )
}

// 摺幾折：直的信摺三折；橫的（扁的）摺一半
const foldsFor = (size) => (size.ratio >= 1 ? 3 : 2)

// 摺起來的信：最下面那折不動（三折時是中間那折），上折往下蓋、下折往上蓋。
// 打開時下折先翻下來，再翻開上折。
function FoldLetter({ letter, size, prep, onOpened }) {
  const top = useRef()
  const bot = useRef()
  const wrap = useRef()
  const [state, setState] = useState('folded')
  const n = foldsFor(size)
  const ph = size.h / n
  const base = 1 // 不動的那折是第 1 折（從 0 算）

  useLayoutEffect(() => {
    gsap.set(top.current, { rotationX: -180, z: 1, transformOrigin: '50% 100%' })
    if (bot.current) gsap.set(bot.current, { rotationX: 180, z: 2, transformOrigin: '50% 0%' })
    gsap.from(wrap.current, { y: -140, scale: 0.6, opacity: 0, duration: 0.8, ease: 'power3.out' })
  }, [])

  function open() {
    if (state !== 'folded') return
    setState('opening')
    const tl = gsap.timeline({ onComplete: onOpened })
    if (bot.current) tl.to(bot.current, { rotationX: 0, z: 0, duration: 0.9, ease: 'power2.inOut' })
    tl.to(top.current, { rotationX: 0, z: 0, duration: 0.9, ease: 'power2.inOut' }, bot.current ? '-=0.25' : 0)
      .to({}, { duration: 0.25 })
  }

  const pieces = prep?.[0]?.slices?.[n]
  const slice = (k) => (
    <div className={'fl-face fl-front' + (pieces ? '' : ' fl-clip')}>
      {pieces ? (
        <img className="fl-img" src={pieces[k]} alt="" draggable="false" style={{ width: size.w, height: ph }} />
      ) : (
        // 動圖、文字信：沿用整張圖往上平移
        <div style={{ transform: `translateY(${-k * ph}px)` }}>
          <Page letter={letter} index={0} size={size} prep={prep} />
        </div>
      )}
    </div>
  )

  return (
    <div className="fl-wrap" ref={wrap} style={{ marginTop: n === 3 ? 0 : ph }}>
      <div className="fl" style={{ width: size.w, height: ph }} onClick={open}>
        <div className="fl-mid">{slice(base)}</div>
        <div className="fl-panel" ref={top} style={{ top: -ph, height: ph }}>
          {slice(0)}
          <div className="fl-face fl-back" />
        </div>
        {n === 3 && (
          <div className="fl-panel" ref={bot} style={{ top: ph, height: ph }}>
            {slice(2)}
            <div className="fl-face fl-back" />
          </div>
        )}
      </div>
      {state === 'folded' && <p className="ub-hint fl-hint">點一下，把信打開</p>}
    </div>
  )
}

// 把卡片圖存到手機：優先跳出系統的分享選單（iPhone 可以選「儲存影像」），不行就直接下載。轉成 PNG 相容性最好。
async function saveImage(dataUrl, name) {
  const img = await new Promise((ok, fail) => {
    const im = new Image()
    im.onload = () => ok(im)
    im.onerror = fail
    im.src = dataUrl
  })
  const c = document.createElement('canvas')
  c.width = img.naturalWidth
  c.height = img.naturalHeight
  c.getContext('2d').drawImage(img, 0, 0)
  const blob = await new Promise((ok) => c.toBlob(ok, 'image/png'))
  const file = new File([blob], `${name}.png`, { type: 'image/png' })
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] })
      return
    } catch (e) {
      if (e.name === 'AbortError') return
    }
  }
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = file.name
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 4000)
}

// 攤開之後：一次看一頁，有下一頁就按「下一頁」翻過去（不用捲動）；最後一頁出現「看完了，點我」
function Pager({ letter, sizes, prep, onFinish }) {
  const [i, setI] = useState(0)
  const [zoom, setZoom] = useState(false)
  const card = useRef()
  const busy = useRef(false)
  const count = sizes.length
  const size = sizes[i]
  const src = letter?.pages?.[i]?.dataUrl

  function go(dir) {
    const next = i + dir
    if (busy.current || next < 0 || next >= count) return
    busy.current = true
    gsap.timeline({ onComplete: () => (busy.current = false) })
      .to(card.current, { rotationY: dir > 0 ? -90 : 90, duration: 0.32, ease: 'power2.in', transformOrigin: dir > 0 ? '0% 50%' : '100% 50%' })
      .call(() => setI(next))
      .set(card.current, { rotationY: dir > 0 ? 90 : -90, transformOrigin: dir > 0 ? '100% 50%' : '0% 50%' })
      .to(card.current, { rotationY: 0, duration: 0.38, ease: 'power2.out' })
  }

  return (
    <div className="ub-open">
      <div className="ub-stage">
        <div ref={card} className={i === 0 ? 'ub-creased ub-creased-' + foldsFor(sizes[0]) : ''}>
          <Page letter={letter} index={i} size={size} prep={prep} />
        </div>
      </div>
      {count > 1 && (
        <div className="ub-nav">
          <button type="button" onClick={() => go(-1)} disabled={i === 0}>‹ 上一頁</button>
          <span>{i + 1} / {count}</span>
          <button type="button" onClick={() => go(1)} disabled={i === count - 1}>下一頁 ›</button>
        </div>
      )}
      {src && (
        <div className="ub-tools">
          <button type="button" onClick={() => setZoom(true)}>放大看</button>
          <button type="button" onClick={() => saveImage(src, `${letter?.name || '卡片'}-${i + 1}`)}>存成圖片</button>
        </div>
      )}
      {i === count - 1 && (
        <button type="button" className="ub-done" onClick={onFinish}>看完了，點我</button>
      )}
      {zoom && src && <Zoom src={src} onClose={() => setZoom(false)} />}
    </div>
  )
}

export default function Unbox({ letter, letterId, season = 'xmas', onReplay }) {
  const [step, setStep] = useState('seal') // seal → opening → pull → out → folded → open → gift → end
  const [eggDone, setEggDone] = useState(false)
  const sizes = usePageSizes(letter)
  const size = sizes?.[0]
  const prep = usePrepared(letter, sizes)
  const svgRef = useRef()
  const flapFront = useRef()
  const flapBack = useRef()
  const sealL = useRef()
  const sealR = useRef()
  const sealMark = useRef()
  const paper = useRef()
  const envelope = useRef()
  const drag = useRef(null)
  const pulled = useRef(0)

  // 信封裡那張摺好的信紙：比例和攤開後摺起來的樣子一樣
  const paperH = Math.min(150, PAPER_W * (size ? size.ratio / foldsFor(size) : 0.5))
  const PULL_MAX = paperH + 40
  const PULL_DONE = paperH * 0.55

  useLayoutEffect(() => {
    roughen(envelope.current, { amp: 0.9 })
    gsap.set(flapFront.current, { transformOrigin: '50% 0%' })
    gsap.set(flapBack.current, { transformOrigin: '50% 100%', scaleY: 0 })
    gsap.from(envelope.current, { y: 40, opacity: 0, duration: 0.9, ease: 'power2.out' })
  }, [])

  function openSeal() {
    if (step !== 'seal') return
    setStep('opening')
    gsap.timeline({ onComplete: () => setStep('pull') })
      .to(sealL.current, { x: -14, y: 30, rotation: -40, opacity: 0, duration: 0.6, ease: 'power2.in', transformOrigin: '50% 50%' })
      .to(sealR.current, { x: 14, y: 30, rotation: 40, opacity: 0, duration: 0.6, ease: 'power2.in', transformOrigin: '50% 50%' }, '<')
      .to(sealMark.current, { opacity: 0, duration: 0.2 }, '<')
      // 封口往上翻：前面那片縮到 0，換後面那片（朝上的）長出來
      .to(flapFront.current, { scaleY: 0, duration: 0.35, ease: 'power1.in' }, '-=0.35')
      .to(flapBack.current, { scaleY: 1, duration: 0.45, ease: 'back.out(1.6)' })
      // 信先自己探出頭一點，提示可以拉
      .to(paper.current, { y: -24, duration: 0.5, ease: 'power2.out' })
    pulled.current = 24
  }

  // 把螢幕上的位移換成 svg 座標
  const toUnits = (px) => (px * 300) / svgRef.current.getBoundingClientRect().width

  function onDown(e) {
    if (step !== 'pull') return
    e.currentTarget.setPointerCapture(e.pointerId)
    drag.current = { y0: e.clientY, start: pulled.current, moved: false }
  }
  function onMove(e) {
    const d = drag.current
    if (!d) return
    const dy = toUnits(d.y0 - e.clientY)
    if (Math.abs(dy) > 4) d.moved = true
    pulled.current = Math.max(0, Math.min(PULL_MAX, d.start + dy))
    gsap.set(paper.current, { y: -pulled.current })
  }
  function onUp() {
    const d = drag.current
    drag.current = null
    if (!d) return
    if (pulled.current > PULL_DONE || !d.moved) takeOut()
    else gsap.to(paper.current, { y: -24, duration: 0.5, ease: 'elastic.out(1, 0.5)', onComplete: () => (pulled.current = 24) })
  }

  function takeOut() {
    setStep('out')
    gsap.timeline({ onComplete: () => setStep('folded') })
      .to(paper.current, { y: -PULL_MAX - 20, duration: 0.45, ease: 'power2.out' })
      .to(envelope.current, { y: 160, opacity: 0, duration: 0.6, ease: 'power2.in' })
  }

  const hint = { seal: '點一下封蠟', pull: '把信往上拉出來' }[step]

  return (
    <div className="ub-root">
      <SnowLayer n={36} size={4} speed={10} seed={5} />
      {['seal', 'opening', 'pull', 'out'].includes(step) && (
        <>
          <svg
            ref={svgRef}
            className={'ub-svg' + (step === 'pull' ? ' ub-grab' : '')}
            viewBox="0 0 300 420"
            onPointerDown={onDown}
            onPointerMove={onMove}
            onPointerUp={onUp}
            onPointerCancel={onUp}
          >
            <defs>
              <clipPath id="ub-in-envelope">
                <rect x="-50" y="-600" width="400" height={600 + ENV.y + ENV.h - 4} />
              </clipPath>
            </defs>
            <g ref={envelope}>
              {/* 信封背面＋打開後朝上的封口 */}
              <rect x={ENV.x} y={ENV.y} width={ENV.w} height={ENV.h} rx="6" fill="#e3d3b4" />
              <g ref={flapBack}>
                <path d={`M${ENV.x} ${ENV.y} L150 ${ENV.y - (FLAP_TIP - ENV.y)} L${ENV.x + ENV.w} ${ENV.y}Z`} fill={`url(#plaid-${season === 'ny' ? 'ny' : 'green'})`} />
                <path d={`M${ENV.x + 12} ${ENV.y} L150 ${ENV.y - (FLAP_TIP - ENV.y) + 14} L${ENV.x + ENV.w - 12} ${ENV.y}Z`} fill="#eadcbf" />
              </g>
              {/* 摺好的信紙（空白，攤開才看得到內容）。整個信封範圍都可以按住往上拉 */}
              <g clipPath="url(#ub-in-envelope)">
                <g ref={paper} data-smooth>
                  <rect x={150 - PAPER_W / 2} y={ENV.y + 14} width={PAPER_W} height={paperH} rx="2" fill="#f7f0e2" stroke={C.creamShade} strokeWidth="1.2" />
                </g>
              </g>
              {/* 信封正面口袋 */}
              <path d={`M${ENV.x} ${ENV.y + 4} L150 ${ENV.y + 98} L${ENV.x + ENV.w} ${ENV.y + 4} L${ENV.x + ENV.w} ${ENV.y + ENV.h - 6} Q${ENV.x + ENV.w} ${ENV.y + ENV.h} ${ENV.x + ENV.w - 6} ${ENV.y + ENV.h} L${ENV.x + 6} ${ENV.y + ENV.h} Q${ENV.x} ${ENV.y + ENV.h} ${ENV.x} ${ENV.y + ENV.h - 6}Z`} fill={C.cream} />
              <path d={`M${ENV.x + 4} ${ENV.y + ENV.h - 4} L150 ${ENV.y + 92} L${ENV.x + ENV.w - 4} ${ENV.y + ENV.h - 4}`} fill="none" stroke={C.creamShade} strokeWidth="1.6" />
              {/* 格紋邊：只沿著口袋的左、下、右邊（不畫上緣，不然會橫過拉出來的信） */}
              <path d={`M${ENV.x + 3} ${ENV.y + 8} V${ENV.y + ENV.h - 3} H${ENV.x + ENV.w - 3} V${ENV.y + 8}`} fill="none" stroke={`url(#plaid-${season === 'ny' ? 'ny' : 'green'})`} strokeWidth="6" strokeLinejoin="round" />
              {/* 郵票：聖誕是聖誕樹，跨年是煙火 */}
              <g transform={`translate(${ENV.x + ENV.w - 52} ${ENV.y + ENV.h - 58})`}>
                <rect width="36" height="44" fill={C.cream} stroke={C.red} strokeWidth="1.4" strokeDasharray="2 2" />
                <rect x="4" y="4" width="28" height="36" fill={C.night1} />
                {season === 'ny' ? (
                  <>
                    {/* 一朵煙火 */}
                    {Array.from({ length: 8 }, (_, i) => {
                      const a = (i * Math.PI * 2) / 8
                      return <circle key={i} cx={18 + Math.cos(a) * 8.5} cy={17 + Math.sin(a) * 8.5} r="1.5" fill={C.mustard} />
                    })}
                    {Array.from({ length: 8 }, (_, i) => {
                      const a = (i * Math.PI * 2) / 8 + 0.39
                      return <circle key={'b' + i} cx={18 + Math.cos(a) * 5} cy={17 + Math.sin(a) * 5} r="1.1" fill={C.red} />
                    })}
                    <circle cx="18" cy="17" r="2" fill="#fff8e6" />
                    <text x="18" y="35" textAnchor="middle" fontSize="8.5" fontFamily="'LXGW WenKai TC', serif" fill={C.cream} data-smooth>2027</text>
                  </>
                ) : (
                  <>
                    <path d="M18 12 L9 30 H27Z" fill={C.olive} />
                    <path d="M18 10 l1.2 2.4 2.6.4-1.9 1.8.5 2.6-2.4-1.2-2.4 1.2.5-2.6-1.9-1.8 2.6-.4z" fill={C.mustard} />
                  </>
                )}
              </g>
              {/* 封口（蓋著的時候） */}
              <path ref={flapFront} d={`M${ENV.x} ${ENV.y} L150 ${FLAP_TIP} L${ENV.x + ENV.w} ${ENV.y} Q${ENV.x + ENV.w} ${ENV.y - 2} ${ENV.x + ENV.w - 6} ${ENV.y - 2} L${ENV.x + 6} ${ENV.y - 2} Q${ENV.x} ${ENV.y - 2} ${ENV.x} ${ENV.y}Z`} fill="#efe3cb" stroke={C.creamShade} strokeWidth="1.4" />
              {/* 封蠟（點它）：分左右兩半，打開時裂開掉下去 */}
              <g className={step === 'seal' ? 'ub-seal' : ''} onClick={openSeal} style={{ cursor: step === 'seal' ? 'pointer' : 'default' }}>
                <circle data-smooth cx="150" cy={FLAP_TIP - 4} r="34" fill="transparent" />
                <g ref={sealL}>
                  <path d={`M150 ${FLAP_TIP - 24} A20 20 0 0 0 150 ${FLAP_TIP + 16} L146 ${FLAP_TIP + 4} L152 ${FLAP_TIP - 4} L147 ${FLAP_TIP - 14}Z`} fill={C.red} />
                </g>
                <g ref={sealR}>
                  <path d={`M150 ${FLAP_TIP - 24} A20 20 0 0 1 150 ${FLAP_TIP + 16} L146 ${FLAP_TIP + 4} L152 ${FLAP_TIP - 4} L147 ${FLAP_TIP - 14}Z`} fill={C.red} />
                </g>
                <g ref={sealMark}>
                  <circle cx="150" cy={FLAP_TIP - 4} r="12" fill="none" stroke={C.redDark} strokeWidth="1.6" />
                  <path d={`M150 ${FLAP_TIP - 12} l2.4 4.8 5.3.8-3.8 3.7.9 5.3-4.8-2.5-4.8 2.5.9-5.3-3.8-3.7 5.3-.8z`} fill={C.redDark} />
                </g>
              </g>
            </g>
          </svg>
          {hint && <p className="ub-hint">{hint}</p>}
        </>
      )}
      {step === 'folded' && size && prep && <FoldLetter letter={letter} size={size} prep={prep} onOpened={() => setStep('open')} />}
      {step === 'open' && sizes && prep && <Pager letter={letter} sizes={sizes} prep={prep} onFinish={() => { track(letterId, 'finished'); setStep('gift') }} />}
      {step === 'gift' &&
        (letter?.egg && !eggDone ? (
          <EggGate letterId={letterId} egg={letter.egg} hint={letter.eggHint} onSolved={() => setEggDone(true)} />
        ) : (
          <Gift gift={letter?.gift} onReplay={onReplay} onOpened={() => track(letterId, 'gift')} onNext={() => setStep('end')} />
        ))}
      {step === 'end' && <Room letterId={letterId} season={season} onReplay={onReplay} />}
      <div className="pb-paper" />
    </div>
  )
}
