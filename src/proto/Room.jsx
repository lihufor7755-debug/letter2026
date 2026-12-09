// 【暫時】小屋裡面：聖誕樹、壁爐，樹下是「回禮區」。
//   · 回禮區每個禮物盒 = 一位朋友的回禮（塗鴉／卡片，可以多個），點開來看
//   · 「我也要回禮」：用手指畫塗鴉、或上傳圖片（卡片），可以分開、也可以多個，署名用自己填的暱稱
//   · 「悄悄話」：只有你看得到
// 回禮區是公開的、不加密。資料存哪裡見 src/lib/wall.js。
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { C } from './paint.jsx'
import { roughen } from './roughen.js'
import { cardFileToDataUrl } from '../editor/imageUtils.js'
import { listGifts, postGift, sendWhisper, wallIsLive } from '../lib/wall.js'
import Doodle from './Doodle.jsx'

// Google 雲端硬碟的圖片可以指定寬度，列表和檢視用小圖，放大才抓原圖，手機省流量
const sized = (url, w) => (/lh3\.googleusercontent\.com\/d\//.test(url) ? `${url}=w${w}` : url)
import Zoom from './Zoom.jsx'

const BOW = [C.mustard, '#3f8a86', C.cream, '#e8786a']
const BOX = [C.red, C.olive, C.night2, C.redDark]

function RoomArt() {
  const ref = useRef()
  useLayoutEffect(() => roughen(ref.current, { amp: 1.3 }), [])
  const tiers = [[0, 74, 58], [-52, 60, 50], [-100, 44, 44], [-142, 28, 38]]
  const balls = [[-26, 560, C.red], [30, 548, C.mustard], [-6, 506, '#3f8a86'], [26, 476, C.red], [-22, 452, C.cream], [4, 420, C.mustard], [-10, 400, C.red]]
  return (
    <svg ref={ref} className="rm-art" viewBox="0 0 400 800" preserveAspectRatio={window.innerWidth / window.innerHeight < 0.56 ? 'xMidYMax slice' : 'xMidYMax meet'}>
      {/* 牆與地板 */}
      <rect data-smooth x="-3000" y="-3000" width="6400" height="3660" fill={C.wood} />
      {Array.from({ length: 80 }, (_, i) => <path key={i} d={`M-1500 ${-1100 + i * 52} Q200 ${-1096 + i * 52} 1900 ${-1100 + i * 52}`} stroke={C.woodDark} strokeWidth="2" fill="none" />)}
      <rect data-smooth x="-3000" y="600" width="6400" height="3000" fill={C.woodDark} />
      <path d="M-1500 600 H1900" stroke="#4a2619" strokeWidth="5" />
      {[0, 1, 2, 3, 4, 5].map((i) => <path key={i} d={`M-1500 ${640 + i * 48} H1900`} stroke="#4a2619" strokeWidth="2" />)}
      {/* 窗：外面是雪夜 */}
      <g transform="translate(34 190)">
        <rect width="104" height="150" fill={C.night1} />
        <path d="M70 26 A16 16 0 1 0 78 52 A12 12 0 1 1 70 26Z" fill="#f3e3b5" />
        {[[20, 40], [40, 90], [80, 100], [60, 130], [14, 120], [90, 70]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="2.2" fill={C.cream} />)}
        <path d="M0 138 Q26 124 52 134 Q80 122 104 136 V150 H0Z" fill={C.cream} />
        <path d="M52 0 V150 M0 75 H104" stroke={C.woodDark} strokeWidth="5" />
        <rect x="-6" y="-6" width="116" height="162" fill="none" stroke={C.woodDark} strokeWidth="9" />
        <path d="M-10 -8 Q8 70 -4 158 L26 158 Q14 70 28 -8Z M114 -8 Q96 70 108 158 L78 158 Q90 70 76 -8Z" fill="url(#plaid-red)" />
      </g>
      {/* 壁爐 */}
      <g transform="translate(276 350)">
        <rect width="104" height="250" fill={C.redDark} />
        {Array.from({ length: 8 }, (_, i) => <path key={i} d={`M0 ${i * 32 + 10} H104`} stroke="#6a2024" strokeWidth="1.6" />)}
        <rect x="-8" y="-10" width="120" height="16" fill={C.woodDark} />
        <path d="M18 250 V170 Q18 140 52 140 Q86 140 86 170 V250Z" fill="#2b1a1c" />
        <g className="rm-fire" data-smooth>
          <path d="M34 250 Q28 214 46 196 Q44 220 56 206 Q70 224 66 250Z" fill={C.mustard} />
          <path d="M42 250 Q40 226 52 216 Q58 232 62 250Z" fill="#e8786a" />
        </g>
        {/* 襪子 */}
        {[12, 44, 76].map((x, i) => <path key={x} d={`M${x} -6 V22 Q${x} 34 ${x + 14} 30 Q${x + 18} 22 ${x + 12} 20 V-6Z`} fill={BOX[i]} />)}
      </g>
      {/* 樹 */}
      <g transform="translate(168 596) scale(1.3)">
        <rect x="-10" y="-8" width="20" height="26" fill={C.woodDark} />
        {tiers.map(([y, w, h], i) => (
          <g key={i} transform={`translate(0 ${y})`}>
            <path d={`M0 ${-h - 20} Q${-w * 0.5} ${-h * 0.4} ${-w} 0 Q0 10 ${w} 0 Q${w * 0.5} ${-h * 0.4} 0 ${-h - 20}Z`} fill={i % 2 ? C.oliveDark : C.olive} />
          </g>
        ))}
        <path d="M0 -190 l7 14 15 2-11 11 3 15-14-8-14 8 3-15-11-11 15-2z" fill={C.mustard} stroke="#b07f22" strokeWidth="1.4" />
        <path d="M-52 -40 Q-10 -20 48 -52 M-40 -96 Q0 -76 38 -102 M-28 -140 Q0 -126 26 -146" stroke={C.cream} strokeWidth="1.4" fill="none" opacity="0.8" />
        {balls.map(([x, y, c], i) => <circle key={i} cx={x * 1.5} cy={y - 580} r="6" fill={c} stroke="#00000033" />)}
        {[[-50, -44], [40, -50], [-34, -98], [32, -104], [-20, -144], [18, -150], [-8, -72], [10, -20]].map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r="3.2" fill={BOW[i % 4]} className="pb-bulb" style={{ animationDelay: `${(i % 4) * 0.35}s` }} />
        ))}
      </g>
      {/* 地毯 */}
      <ellipse cx="200" cy="690" rx="190" ry="46" fill="url(#plaid-red)" stroke={C.redDark} strokeWidth="2" />
      {/* 頂上的燈串 */}
      <path d="M-10 40 Q100 78 200 40 Q300 2 410 40" stroke={C.ink} strokeWidth="1.2" fill="none" />
      {Array.from({ length: 11 }, (_, i) => {
        const x = 10 + i * 38
        const y = 40 + Math.sin(i * 0.55 - 0.4) * 24 + 12
        return <circle key={i} cx={x} cy={y} r="4.2" fill={BOW[i % 4]} className="pb-bulb" style={{ animationDelay: `${(i % 4) * 0.3}s` }} />
      })}
    </svg>
  )
}

// 回禮區的禮物盒
function Box({ g, i, onOpen }) {
  const c = BOX[i % BOX.length]
  const b = BOW[i % BOW.length]
  return (
    <button type="button" className={'rm-box' + (g.hidden ? ' rm-box-off' : '')} onClick={() => onOpen(g)}>
      <svg viewBox="0 0 80 74">
        <rect x="8" y="30" width="64" height="38" rx="2" fill={c} stroke="#00000044" strokeWidth="1.5" />
        <rect x="36" y="30" width="8" height="38" fill={b} />
        <rect x="4" y="20" width="72" height="14" rx="2" fill={c} stroke="#00000044" strokeWidth="1.5" />
        <rect x="36" y="20" width="8" height="14" fill={b} />
        <path d="M40 20 Q26 4 20 12 Q18 20 40 20Z M40 20 Q54 4 60 12 Q62 20 40 20Z" fill={b} />
      </svg>
      <span>{g.nick || '匿名'}</span>
      {g.items?.length > 1 && <em>{g.items.length}</em>}
      {g.hidden && <i className="rm-box-hidden">已隱藏</i>}
    </button>
  )
}

function Viewer({ g, onClose }) {
  const [k, setK] = useState(0)
  const [zoom, setZoom] = useState(false)
  const it = g.items[k]
  return (
    <div className="rm-sheet rm-viewer" onClick={onClose}>
      <div className="rm-panel" onClick={(e) => e.stopPropagation()}>
        <p className="rm-who">{g.nick || '匿名'} 的回禮{g.who && g.who !== g.nick ? `（${g.who}）` : ''}</p>
        {it && <img className="rm-img" src={sized(it.url, 900)} alt="" onClick={() => setZoom(true)} />}
        {g.items.length > 1 && (
          <div className="ub-nav">
            <button type="button" onClick={() => setK(Math.max(0, k - 1))} disabled={k === 0}>‹</button>
            <span>{k + 1} / {g.items.length}</span>
            <button type="button" onClick={() => setK(Math.min(g.items.length - 1, k + 1))} disabled={k === g.items.length - 1}>›</button>
          </div>
        )}
        {g.text && <p className="rm-text">{g.text}</p>}
        <button type="button" className="rm-close" onClick={onClose}>關起來</button>
      </div>
      {zoom && it && <Zoom src={sized(it.url, 2000)} onClose={() => setZoom(false)} />}
    </div>
  )
}

function Compose({ onClose, onSend }) {
  const [tab, setTab] = useState('doodle')
  const [items, setItems] = useState([])
  const [nick, setNick] = useState(() => { try { return localStorage.getItem('letter2026.nick') || '' } catch { return '' } })
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')

  async function upload(e) {
    const files = [...(e.target.files || [])]
    e.target.value = ''
    const got = []
    for (const f of files) got.push({ kind: 'card', dataUrl: await cardFileToDataUrl(f, 1200) })
    setItems((o) => [...o, ...got])
  }
  async function send() {
    if (!items.length) return setMsg('先畫一張塗鴉，或上傳一張卡片。')
    if (!nick.trim()) return setMsg('請填一個顯示的名字（可以是暱稱）。')
    setBusy(true)
    try { localStorage.setItem('letter2026.nick', nick.trim()) } catch { /* 略過 */ }
    await onSend({ nick: nick.trim().slice(0, 20), text: text.trim().slice(0, 300), items })
  }

  return (
    <div className="rm-sheet" onClick={onClose}>
      <div className="rm-panel" onClick={(e) => e.stopPropagation()}>
        <p className="rm-who">我也要回禮</p>
        <div className="rm-tabs">
          <button type="button" className={tab === 'doodle' ? 'on' : ''} onClick={() => setTab('doodle')}>畫塗鴉</button>
          <button type="button" className={tab === 'card' ? 'on' : ''} onClick={() => setTab('card')}>上傳卡片／圖片</button>
        </div>
        {tab === 'doodle' ? (
          <Doodle onSave={(dataUrl) => { setItems((o) => [...o, { kind: 'doodle', dataUrl }]); setMsg('已加入！可以再畫一張，或直接送出。') }} />
        ) : (
          <label className="rm-upload">
            ＋ 選圖片（可以一次選很多張）
            <input type="file" accept="image/png,image/jpeg,image/webp,image/gif" multiple hidden onChange={upload} />
          </label>
        )}
        {!!items.length && (
          <div className="rm-thumbs">
            {items.map((it, i) => (
              <div key={i} className="rm-thumb">
                <img src={it.dataUrl} alt="" />
                <small>{it.kind === 'doodle' ? '塗鴉' : '卡片'}</small>
                <button type="button" aria-label="移除" onClick={() => setItems((o) => o.filter((x) => x !== it))}>×</button>
              </div>
            ))}
          </div>
        )}
        <label className="rm-field">顯示的名字（大家都看得到）<input value={nick} maxLength={20} onChange={(e) => setNick(e.target.value)} placeholder="暱稱或匿名都可以" /></label>
        <label className="rm-field">想說的話（選填，大家都看得到）<textarea value={text} maxLength={300} rows={2} onChange={(e) => setText(e.target.value)} /></label>
        {msg && <p className="rm-msg">{msg}</p>}
        <p className="rm-warn">回禮區是公開的，所有朋友都看得到，不要放不想讓別人看到的東西。</p>
        <div className="rm-row">
          <button type="button" className="rm-close" onClick={onClose}>先不要</button>
          <button type="button" className="rm-send" disabled={busy} onClick={send}>{busy ? '送出中…' : '放進回禮區'}</button>
        </div>
      </div>
    </div>
  )
}

function Whisper({ onClose, onSend }) {
  const [text, setText] = useState('')
  const [done, setDone] = useState(false)
  return (
    <div className="rm-sheet" onClick={onClose}>
      <div className="rm-panel" onClick={(e) => e.stopPropagation()}>
        <p className="rm-who">悄悄話</p>
        {done ? (
          <p className="rm-text">收到了，謝謝你。</p>
        ) : (
          <>
            <p className="rm-warn" style={{ marginTop: 0 }}>只有我看得到，不會出現在回禮區。</p>
            <textarea className="rm-whisper" rows={5} maxLength={1000} value={text} onChange={(e) => setText(e.target.value)} />
          </>
        )}
        <div className="rm-row">
          <button type="button" className="rm-close" onClick={onClose}>{done ? '關起來' : '先不要'}</button>
          {!done && <button type="button" className="rm-send" disabled={!text.trim()} onClick={async () => { await onSend(text.trim()); setDone(true) }}>送出</button>}
        </div>
      </div>
    </div>
  )
}

// 只有你看得到：所有人的悄悄話
function Whispers({ list, onClose }) {
  return (
    <div className="rm-sheet" onClick={onClose}>
      <div className="rm-panel" onClick={(e) => e.stopPropagation()}>
        <p className="rm-who">悄悄話</p>
        {!list.length && <p className="rm-text">還沒有人寫悄悄話</p>}
        {list.map((w, i) => (
          <article key={i} className="rm-note">
            <p className="rm-note-top">
              <b>{w.name || '（名單上沒有這個人）'}</b>
              <span>{new Date(w.time).toLocaleString('zh-TW', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</span>
            </p>
            <p className="rm-text">{w.text}</p>
          </article>
        ))}
        <button type="button" className="rm-close" onClick={onClose}>關起來</button>
      </div>
    </div>
  )
}

// 只有你看得到：誰領了、誰還沒
function People({ list, onClose }) {
  return (
    <div className="rm-sheet" onClick={onClose}>
      <div className="rm-panel" onClick={(e) => e.stopPropagation()}>
        <p className="rm-who">名單</p>
        {!list.length && <p className="rm-text">名單是空的。在編輯器按一次「存檔並加密」就會同步進來。</p>}
        {!!list.length && (
          <table className="rm-table">
            <thead><tr><th>名字</th><th>狀態</th><th>回禮</th><th>悄悄話</th></tr></thead>
            <tbody>
              {list.map((p, i) => (
                <tr key={i}><td>{p.name}</td><td>{p.status}</td><td>{p.gifts || ''}</td><td>{p.whispers || ''}</td></tr>
              ))}
            </tbody>
          </table>
        )}
        <button type="button" className="rm-close" onClick={onClose}>關起來</button>
      </div>
    </div>
  )
}

/**
 * 小屋裡面。兩種模式：
 *   朋友（預設）：看得到大家的回禮，可以自己回禮、寫悄悄話給你
 *   你自己（owner）：同一個房間，但看得到全部（含被隱藏的回禮）、所有悄悄話和名單
 */
export default function Room({ letterId, onReplay, owner = false, data = null, onRefresh }) {
  const shelf = useRef()
  const [canScroll, setCanScroll] = useState(false)
  const [gifts, setGifts] = useState(null)
  const [panel, setPanel] = useState(null) // 'compose' | 'whisper' | 'whispers' | 'people' | { view: gift }
  const intro = useRef()

  const refresh = useCallback(() => {
    if (owner) return onRefresh?.()
    return listGifts().then(setGifts)
  }, [owner, onRefresh])
  useEffect(() => { if (!owner) refresh() }, [owner, refresh])
  useEffect(() => {
    gsap.timeline()
      .fromTo(intro.current, { opacity: 1 }, { opacity: 0, duration: 1.4, delay: 1.1, ease: 'power1.inOut' })
      .set(intro.current, { display: 'none' })
  }, [])

  const list = owner ? data?.gifts || [] : gifts
  // 禮物多的時候排成兩列，還是放不下就左右滑
  const rows = (list?.length || 0) > 7 ? 2 : 1
  useEffect(() => {
    const el = shelf.current
    if (!el) return
    const check = () => setCanScroll(el.scrollWidth > el.clientWidth + 8)
    check()
    const ro = new ResizeObserver(check)
    ro.observe(el)
    return () => ro.disconnect()
  }, [list])
  const whispers = data?.whispers || []
  const people = data?.people || []

  return (
    <div className="rm">
      <RoomArt />
      <div className="rm-glow" />
      <div className="rm-top">
        <p>{owner ? '我的房間' : '回禮區'}</p>
        <small>{list ? `${list.length} 份回禮` : '…'}</small>
      </div>
      <div className={'rm-shelf-wrap' + (canScroll ? ' rm-can-scroll' : '')}>
        <div
          className="rm-shelf"
          ref={shelf}
          style={{ gridTemplateRows: `repeat(${rows}, auto)`, '--box': rows > 1 ? '56px' : '74px' }}
        >
          {list && list.map((g, i) => <Box key={i} g={g} i={i} onOpen={(x) => setPanel({ view: x })} />)}
          {list && !list.length && <p className="rm-empty">{owner ? '還沒有人放回禮' : '還沒有人放回禮，你當第一個吧'}</p>}
        </div>
        {canScroll && <span className="rm-more">← 左右滑看全部 →</span>}
      </div>
      <div className="rm-actions">
        {owner ? (
          <>
            <button type="button" className="rm-send" onClick={() => setPanel('whispers')}>悄悄話 {whispers.length}</button>
            <button type="button" className="rm-ghost" onClick={() => setPanel('people')}>名單 {people.length}</button>
            <button type="button" className="rm-ghost" onClick={refresh}>↻ 更新</button>
          </>
        ) : (
          <>
            <button type="button" className="rm-send" onClick={() => setPanel('compose')}>我也要回禮</button>
            <button type="button" className="rm-ghost" onClick={() => setPanel('whisper')}>悄悄話給我</button>
            <button type="button" className="rm-ghost" onClick={onReplay}>↻ 再看一次開場</button>
          </>
        )}
      </div>
      {!wallIsLive && !owner && <p className="rm-demo">示範模式：回禮只存在這支手機，朋友之間還看不到彼此的</p>}
      {panel?.view && <Viewer g={panel.view} onClose={() => setPanel(null)} />}
      {panel === 'compose' && (
        <Compose
          onClose={() => setPanel(null)}
          onSend={async (g) => {
            await postGift({ id: letterId, ...g })
            setPanel(null)
            await refresh()
          }}
        />
      )}
      {panel === 'whispers' && <Whispers list={whispers} onClose={() => setPanel(null)} />}
      {panel === 'people' && <People list={people} onClose={() => setPanel(null)} />}
      {panel === 'whisper' && <Whisper onClose={() => setPanel(null)} onSend={(text) => sendWhisper({ id: letterId, text })} />}
      <div ref={intro} className="rm-intro">{owner ? '回到小屋…' : '走進小屋…'}</div>
    </div>
  )
}
