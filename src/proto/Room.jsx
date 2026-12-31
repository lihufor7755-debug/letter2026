// 小屋裡面：左邊牆、窗、聖誕樹、壁爐，寬版的空間，手機可以左右滑。
//   · 每一份回禮 = 房間裡一樣東西（禮物盒／吊飾／襪子／畫框），點一下打開看內容
//   · 朋友可以拖自己放的那一份換位置；在「我的房間」你可以拖全部，位置會存起來
//   · 「悄悄話」只有你看得到
// 回禮區是公開的、不加密。資料存哪裡見 src/lib/wall.js。
import { useCallback, useEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { C } from './paint.jsx'
import { cardFileToDataUrl, makeMosaic } from '../editor/imageUtils.js'
import { forgetCode, listGifts, moveGifts, myGiftUids, postGift, rememberCode, savedCode, sendWhisper, wallIsLive } from '../lib/wall.js'
import Doodle from './Doodle.jsx'
import Zoom from './Zoom.jsx'
import RoomArt from './RoomArt.jsx'
import NYRoomArt from './NYRoomArt.jsx'
import RoomItems, { defaultPos, withPos } from './RoomItems.jsx'
import GiftLook, { COUNTS, typeNamesFor } from './giftLooks.jsx'

// Google 雲端硬碟的圖片可以指定寬度，檢視用小圖，放大才抓原圖，手機省流量
const sized = (url, w) => (/lh3\.googleusercontent\.com\/d\//.test(url) ? `${url}=w${w}` : url)

function Viewer({ g, onClose, onUnlock }) {
  const [k, setK] = useState(0)
  const [zoom, setZoom] = useState(false)
  const it = g.items?.[k]

  if (g.locked)
    return (
      <div className="rm-sheet" onClick={onClose}>
        <div className="rm-panel" onClick={(e) => e.stopPropagation()}>
          <p className="rm-who">{g.nick || '匿名'} 的回禮</p>
          <p className="rm-locked-note">🔒 請輸入四字密碼</p>
          <div className="rm-row">
            <button type="button" className="rm-close" onClick={onClose}>關起來</button>
            <button type="button" className="rm-send" onClick={onUnlock}>輸入密碼</button>
          </div>
        </div>
      </div>
    )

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

function Whisper({ onClose, onSend }) {
  const [text, setText] = useState('')
  const [name, setName] = useState(() => { try { return localStorage.getItem('letter2026.nick') || '' } catch { return '' } })
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState(false)
  const sent = useRef(false) // 按鈕按下去到送完之間還是有空檔，用這個保證只送一次

  async function send() {
    if (sent.current) return
    sent.current = true
    setBusy(true)
    const who = name.trim().slice(0, 20)
    if (who) { try { localStorage.setItem('letter2026.nick', who) } catch { /* 略過 */ } }
    try {
      await onSend(text.trim(), who)
    } finally {
      setBusy(false)
      setDone(true)
    }
  }

  return (
    <div className="rm-sheet" onClick={busy ? undefined : onClose}>
      <div className="rm-panel" onClick={(e) => e.stopPropagation()}>
        <p className="rm-who">悄悄話</p>
        {done ? (
          <p className="rm-text">收到了，謝謝你。</p>
        ) : (
          <>
            <p className="rm-warn" style={{ marginTop: 0 }}>只有我看得到，不會出現在回禮區。</p>
            <textarea className="rm-whisper" rows={5} maxLength={1000} value={text} disabled={busy} onChange={(e) => setText(e.target.value)} />
            <label className="rm-field">你的名字（選填，一封信多個人共用時可以讓我知道是誰）
              <input value={name} maxLength={20} disabled={busy} onChange={(e) => setName(e.target.value)} placeholder="留空也可以" />
            </label>
          </>
        )}
        <div className="rm-row">
          <button type="button" className="rm-close" disabled={busy} onClick={onClose}>{done ? '關起來' : '先不要'}</button>
          {!done && (
            <button type="button" className="rm-send" disabled={busy || !text.trim()} onClick={send}>
              {busy ? '送出中…' : '送出'}
            </button>
          )}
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

// 有馬賽克或上鎖的回禮時：輸入四字密碼才看得到內容和照片
function Unlock({ onClose, onTry }) {
  const [code, setCode] = useState('')
  const [state, setState] = useState('idle') // idle | checking | wrong
  const [shake, setShake] = useState(0)

  async function submit(e) {
    e?.preventDefault?.()
    if (state === 'checking') return
    setState('checking')
    const ok = await onTry(code.trim())
    if (ok) return
    setState('wrong')
    setShake((n) => n + 1)
  }

  return (
    <div className="rm-sheet" onClick={onClose}>
      <div className={'rm-panel' + (shake ? ' lt-shake' : '')} key={shake} onClick={(e) => e.stopPropagation()}>
        <p className="rm-who">🔒 請輸入四字密碼</p>
        <form className="rm-code" onSubmit={submit}>
          <input
            value={code}
            onChange={(e) => { setCode(e.target.value); if (state === 'wrong') setState('idle') }}
            inputMode="numeric"
            autoComplete="off"
            maxLength={12}
            aria-label="四字密碼"
            disabled={state === 'checking'}
          />
        </form>
        {state === 'wrong' && <p className="rm-warn">密碼不對，再試一次。</p>}
        <div className="rm-row">
          <button type="button" className="rm-close" onClick={onClose}>先不要</button>
          <button type="button" className="rm-send" disabled={state === 'checking' || !code.trim()} onClick={submit}>
            {state === 'checking' ? '確認中…' : '解鎖'}
          </button>
        </div>
      </div>
    </div>
  )
}

// 回禮：先挑一樣東西，再放進塗鴉或圖片
function Compose({ onClose, onSend, season = 'xmas' }) {
  const names = typeNamesFor(season)
  const [type, setType] = useState(Object.keys(names)[0])
  const [style, setStyle] = useState(0)
  const [tab, setTab] = useState('doodle')
  const [items, setItems] = useState([])
  const [nick, setNick] = useState(() => { try { return localStorage.getItem('letter2026.nick') || '' } catch { return '' } })
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')
  const sent = useRef(false)

  async function upload(e) {
    const files = [...(e.target.files || [])]
    e.target.value = ''
    const got = []
    for (const f of files) got.push({ kind: 'card', dataUrl: await cardFileToDataUrl(f, 1200) })
    setItems((o) => [...o, ...got])
  }
  async function send() {
    if (sent.current) return
    if (!items.length) return setMsg('先畫一張塗鴉，或上傳一張圖。')
    if (!nick.trim()) return setMsg('請填一個顯示的名字（可以是暱稱）。')
    sent.current = true
    setBusy(true)
    try { localStorage.setItem('letter2026.nick', nick.trim()) } catch { /* 略過 */ }
    try {
      // 順手做一張 16×16 的馬賽克：這份回禮如果上鎖，別人只會看到這張
      let mo = ''
      try { mo = await makeMosaic(items[0].dataUrl) } catch { /* 做不出來就算了 */ }
      await onSend({ nick: nick.trim().slice(0, 20), text: text.trim().slice(0, 300), items, type, style, mo })
    } catch {
      sent.current = false
      setBusy(false)
      setMsg('送出失敗，請再試一次。')
    }
  }

  return (
    <div className="rm-sheet" onClick={onClose}>
      <div className="rm-panel" onClick={(e) => e.stopPropagation()}>
        <p className="rm-who">我也要回禮</p>

        <p className="rm-step">1・挑一樣東西</p>
        <div className="rm-tabs">
          {Object.entries(names).map(([t, label]) => (
            <button key={t} type="button" className={type === t ? 'on' : ''} onClick={() => { setType(t); setStyle(0) }}>{label}</button>
          ))}
        </div>
        <div className="rm-styles">
          {Array.from({ length: COUNTS[type] }, (_, i) => (
            <button key={i} type="button" className={'rm-style' + (style === i ? ' on' : '')} onClick={() => setStyle(i)} aria-label={`款式 ${i + 1}`}>
              <GiftLook type={type} style={i} src={items[0]?.dataUrl} />
            </button>
          ))}
        </div>
        {type === 'frame' && <p className="rm-note-tip">{season === 'ny' ? '相框' : '畫框'}會直接把你的圖掛在牆上，大家不用點開就看得到。</p>}

        <p className="rm-step">2・放進塗鴉或圖片</p>
        <div className="rm-tabs">
          <button type="button" className={tab === 'doodle' ? 'on' : ''} onClick={() => setTab('doodle')}>畫塗鴉</button>
          <button type="button" className={tab === 'card' ? 'on' : ''} onClick={() => setTab('card')}>上傳圖片</button>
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
                <small>{it.kind === 'doodle' ? '塗鴉' : '圖片'}</small>
                <button type="button" aria-label="移除" onClick={() => setItems((o) => o.filter((x) => x !== it))}>×</button>
              </div>
            ))}
          </div>
        )}

        <p className="rm-step">3・署名</p>
        <label className="rm-field">顯示的名字（大家都看得到）<input value={nick} maxLength={20} onChange={(e) => setNick(e.target.value)} placeholder="暱稱或匿名都可以" /></label>
        <label className="rm-field">想說的話（選填）<textarea value={text} maxLength={300} rows={2} onChange={(e) => setText(e.target.value)} /></label>
        {msg && <p className="rm-msg">{msg}</p>}
        <p className="rm-warn">回禮區是公開的，所有朋友都看得到。</p>
        <div className="rm-row">
          <button type="button" className="rm-close" disabled={busy} onClick={onClose}>先不要</button>
          <button type="button" className="rm-send" disabled={busy} onClick={send}>{busy ? '送出中…' : '放進房間'}</button>
        </div>
      </div>
    </div>
  )
}

/**
 * 小屋裡面。兩種模式：
 *   朋友（預設）：看得到大家的回禮，可以自己回禮、寫悄悄話給你，並拖自己那一份換位置
 *   你自己（owner）：同一個房間，但看得到全部（含被隱藏的）、所有悄悄話和名單，而且可以拖全部
 */
export default function Room({ letterId, onReplay, owner = false, data = null, onRefresh, authKey, season = 'xmas' }) {
  // 正在看哪一間（可以去看另一季的房間，但只有自己那一季才能放東西）
  const [room, setRoom] = useState(season)
  const mySeason = season
  const [gifts, setGifts] = useState(null)
  const [panel, setPanel] = useState(null) // 'compose' | 'whisper' | 'whispers' | 'people' | { view: gift }
  const [moved, setMoved] = useState({}) // 剛拖過、還沒重新抓資料的位置
  const intro = useRef()
  const stage = useRef()
  const scroller = useRef()

  const refresh = useCallback(() => {
    if (owner) return onRefresh?.()
    return listGifts().then(setGifts)
  }, [owner, onRefresh])

  // 試解鎖碼：對了就帶著碼重抓一次，網友的回禮才會回傳原圖
  async function tryCode(code) {
    const list = await listGifts(code)
    if (list.some((g) => g.locked)) return false
    rememberCode(code)
    setGifts(list)
    setPanel(null)
    return true
  }
  useEffect(() => { if (!owner) refresh() }, [owner, refresh])

  useEffect(() => {
    gsap.timeline()
      .fromTo(intro.current, { opacity: 1 }, { opacity: 0, duration: 1.4, delay: 1.1, ease: 'power1.inOut' })
      .set(intro.current, { display: 'none' })
    // 一進來先捲到中間（樹的位置）
    const el = scroller.current
    if (el) el.scrollLeft = (el.scrollWidth - el.clientWidth) / 2
  }, [])

  const raw = owner ? data?.gifts : gifts
  // 朋友只拖得動自己放的那幾份（這台裝置記得 uid）；在「我的房間」你拖得動全部
  const mineUids = myGiftUids()
  const inRoom = (raw || []).filter((g) => (g.season === 'ny' ? 'ny' : 'xmas') === room)
  const shown = withPos(inRoom, room).map((g) => ({ ...g, ...(moved[g.uid] || {}), mine: mineUids.includes(g.uid) }))
  const anyLocked = !owner && shown.some((g) => g.locked)
  const whispers = data?.whispers || []
  const people = data?.people || []

  async function handleMove(uid, x, y) {
    setMoved((m) => ({ ...m, [uid]: { x, y } }))
    try {
      await moveGifts({ id: letterId, key: owner ? authKey : undefined, moves: [{ uid, x, y }] })
    } catch { /* 存不進去也沒關係，畫面已經移動了 */ }
  }

  async function handleSend(g) {
    const { type, style, mo, ...rest } = g
    const i = shown.filter((x) => x.type === type).length
    const at = defaultPos(type, i, mySeason)
    await postGift({ id: letterId, ...rest, look: { type, style, mo, season: mySeason, ...at } })
    setPanel(null)
    await refresh()
  }

  return (
    <div className="rm">
      <div className="rm-scroll" ref={scroller}>
        <div className="rm-stage" ref={stage}>
          {room === 'ny' ? <NYRoomArt /> : <RoomArt />}
          <div className="rm-glow" />
          {raw && <RoomItems list={shown} myId={letterId} owner={owner} season={room} onOpen={(x) => setPanel({ view: x })} onMove={handleMove} stageRef={stage} />}
        </div>
      </div>

      {anyLocked && (
        <button type="button" className="rm-unlock" onClick={() => setPanel('unlock')}>🔒 請輸入四字密碼</button>
      )}
      <div className="rm-scrim" />
      {!owner && <button type="button" className="rm-replay" onClick={onReplay}>↻ 開場</button>}

      <div className="rm-top">
        <p>{owner ? '我的房間' : room === 'ny' ? '跨年房間' : '聖誕房間'}</p>
        <small>{raw ? `${shown.length} 份回禮・左右滑看整個房間` : '…'}</small>
      </div>

      {raw && !shown.length && <p className="rm-empty">{room !== mySeason || owner ? '這間還沒有人放回禮' : '還沒有人放回禮，你當第一個吧'}</p>}

      <div className="rm-actions">
        {owner ? (
          <>
            <button type="button" className="rm-send" onClick={() => setPanel('whispers')}>悄悄話 {whispers.length}</button>
            <button type="button" className="rm-ghost" onClick={() => setPanel('people')}>名單 {people.length}</button>
            <button type="button" className="rm-ghost" onClick={() => setRoom(room === 'ny' ? 'xmas' : 'ny')}>
              {room === 'ny' ? '🎄 聖誕房間' : '🎆 跨年房間'}
            </button>
            <button type="button" className="rm-ghost" onClick={refresh}>↻ 更新</button>
          </>
        ) : (
          <>
            {room === mySeason ? (
              <button type="button" className="rm-send" onClick={() => setPanel('compose')}>我也要回禮</button>
            ) : (
              <span className="rm-visit">參觀中・這間不能放東西</span>
            )}
            <button type="button" className="rm-ghost" onClick={() => setRoom(room === 'ny' ? 'xmas' : 'ny')}>
              {room === 'ny' ? '🎄 去聖誕房間' : '🎆 去跨年房間'}
            </button>
            <button type="button" className="rm-ghost" onClick={() => setPanel('whisper')}>悄悄話給我</button>
          </>
        )}
      </div>

      {!wallIsLive && !owner && <p className="rm-demo">示範模式：回禮只存在這支手機，朋友之間還看不到彼此的</p>}
      {panel?.view && <Viewer g={panel.view} onClose={() => setPanel(null)} onUnlock={() => setPanel('unlock')} />}
      {panel === 'compose' && <Compose season={mySeason} onClose={() => setPanel(null)} onSend={handleSend} />}
      {panel === 'unlock' && <Unlock onClose={() => setPanel(null)} onTry={tryCode} />}
      {panel === 'whispers' && <Whispers list={whispers} onClose={() => setPanel(null)} />}
      {panel === 'people' && <People list={people} onClose={() => setPanel(null)} />}
      {panel === 'whisper' && <Whisper onClose={() => setPanel(null)} onSend={(text, name) => sendWhisper({ id: letterId, text, name })} />}
      <div ref={intro} className="rm-intro">{owner ? '回到小屋…' : season === 'ny' ? '走上天台…' : '走進小屋…'}</div>
    </div>
  )
}
