import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import Card, { CARD_UNITS, resolveSrc } from '../Card.jsx'
import DecorationLayer, { constrain } from './DecorationLayer.jsx'
import ImageCropper from './ImageCropper.jsx'
import { readFileAsDataUrl, cardFileToDataUrl, giftFileToDataUrl } from './imageUtils.js'
import CardPages from '../CardPages.jsx'

// 本機信件編輯器：寫信、設通關密語、放照片、拖曳貼紙，存回 friends.local.json。
// 只在你電腦上執行（npm run editor），不會出現在公開網站。

// 貼紙分類（資料夾名稱 → 顯示名稱）；不在清單裡的資料夾會用資料夾名稱顯示
const CATEGORIES = [
  ['festive', '🎄 節慶精選'],
  ['mine', '📁 我的貼紙'],
  ['smileys', '😊 表情'],
  ['people', '🙋 人物'],
  ['animals', '🐻 動物與自然'],
  ['food', '🍰 食物飲料'],
  ['activities', '🎉 活動'],
  ['travel', '🏠 旅遊地點'],
  ['objects', '🎁 物品'],
  ['symbols', '💖 符號'],
]

const SITE_URL = 'https://lihufor7755-debug.github.io/letter2026/'
// 跨年版的連結要帶 ?s=ny，開場才知道要放城市天台那一套（那時還沒輸入密碼，讀不到信裡的設定）
const linkFor = (f) => (f?.season === 'ny' ? `${SITE_URL}?s=ny` : SITE_URL)

const blankFriend = (prev) => ({
  name: '',
  season: 'ny', // xmas = 聖誕版開場與房間；ny = 跨年版
  circle: 'real', // real = 現實朋友（回禮直接看得到）；online = 網友（回禮會上鎖＋馬賽克）
  password: '',
  passphrase: '',
  eggHint: '',
  eggContent: '',
  letter: '',
  signature: prev?.signature || '',
  date: prev?.date || '',
  photo: '',
  pages: [],
  decorations: [],
  uploadedImages: [],
})

function useCardMetrics(innerRef, contentRef, deps) {
  const [m, setM] = useState(null)
  const measure = useCallback(() => {
    const inner = innerRef.current
    const c = contentRef.current
    if (!inner || !c) return
    const unit = inner.offsetWidth / CARD_UNITS
    setM({
      widthPx: inner.offsetWidth,
      H: inner.offsetHeight / unit,
      content: { x: c.offsetLeft / unit, y: c.offsetTop / unit, w: c.offsetWidth / unit, h: c.offsetHeight / unit },
    })
  }, [innerRef, contentRef])
  useLayoutEffect(() => {
    measure()
    const ro = new ResizeObserver(measure)
    if (innerRef.current) ro.observe(innerRef.current)
    if (contentRef.current) ro.observe(contentRef.current)
    return () => ro.disconnect()
  }, [measure, ...deps]) // eslint-disable-line react-hooks/exhaustive-deps
  return m
}

export default function Editor() {
  const [friends, setFriends] = useState(null)
  const [fileExists, setFileExists] = useState(true)
  const [idx, setIdx] = useState(0)
  const [dirty, setDirty] = useState(false)
  const [saveMsg, setSaveMsg] = useState('')
  const [stickers, setStickers] = useState([])
  const [selected, setSelected] = useState(null)
  const [preview, setPreview] = useState(false)
  const [copied, setCopied] = useState('')
  const [build, setBuild] = useState(null) // null | { busy } | { ok, output, check }
  const [sync, setSync] = useState(null) // null | { hasKey, input, msg }
  const [cropping, setCropping] = useState(null) // { kind: 'photo'|'sticker', src }
  const [cat, setCat] = useState('festive')
  const [query, setQuery] = useState('')
  const innerRef = useRef(null)
  const contentRef = useRef(null)

  useEffect(() => {
    fetch('/api/friends').then((r) => r.json()).then((d) => {
      setFriends(d.friends)
      setFileExists(d.exists)
    })
    fetch('/api/stickers').then((r) => r.json()).then(setStickers)
  }, [])

  const friend = friends?.[idx]
  const metrics = useCardMetrics(innerRef, contentRef, [idx, preview, friend?.photo, !!friend])

  // ── 資料修改 ──
  function update(patch) {
    setFriends((fs) => fs.map((f, i) => (i === idx ? { ...f, ...patch } : f)))
    setDirty(true)
    setSaveMsg('')
  }

  const save = useCallback(async () => {
    if (!friends) return false
    const names = friends.map((f) => f.name.trim())
    if (names.some((n) => !n)) return setSaveMsg('⚠ 有朋友還沒填名字'), false
    const empty = friends.find((f) => !f.pages?.length && !f.letter?.trim())
    if (empty) return setSaveMsg(`⚠「${empty.name}」還沒有卡片圖或信件內容`), false
    setSaveMsg('儲存中…')
    const res = await fetch('/api/friends', { method: 'PUT', body: JSON.stringify(friends) })
    if (res.ok) {
      setDirty(false)
      setFileExists(true)
      setSaveMsg('✅ 已儲存到 friends.local.json')
      return true
    }
    setSaveMsg('❌ 儲存失敗：' + ((await res.json()).error || res.status))
    return false
  }, [friends])

  async function openSync() {
    const d = await (await fetch('/api/admin')).json()
    setSync({ hasKey: d.hasKey, input: '', msg: '' })
  }
  async function saveKey() {
    const res = await fetch('/api/admin', { method: 'PUT', body: JSON.stringify({ adminKey: sync.input }) })
    if (res.ok) setSync({ hasKey: true, input: '', msg: '✅ 已存好。下次按「存檔並加密」就會自動寫進試算表。' })
    else setSync({ ...sync, msg: '❌ ' + ((await res.json()).error || res.status) })
  }

  // 存檔 → 加密 → 重新讀回檔案（加密會幫沒有密碼的朋友產生密碼，要顯示出來）
  async function saveAndBuild() {
    setBuild({ busy: true })
    if (!(await save())) return setBuild(null)
    try {
      const r = await (await fetch('/api/build', { method: 'POST' })).json()
      const d = await (await fetch('/api/friends')).json()
      setFriends(d.friends)
      setBuild(r)
    } catch (e) {
      setBuild({ ok: false, output: String(e), check: { missing: [], letters: 0 } })
    }
  }

  useEffect(() => {
    const onKey = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 's') {
        e.preventDefault()
        save()
      }
      const typing = ['INPUT', 'TEXTAREA'].includes(document.activeElement?.tagName)
      if (!typing && selected != null && (e.key === 'Delete' || e.key === 'Backspace')) {
        e.preventDefault()
        removeDecoration(selected)
      }
    }
    const onUnload = (e) => {
      if (dirty) e.preventDefault()
    }
    window.addEventListener('keydown', onKey)
    window.addEventListener('beforeunload', onUnload)
    return () => {
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('beforeunload', onUnload)
    }
  })

  // 一鍵複製：瀏覽器擋住剪貼簿時，退回用隱藏的輸入框複製
  async function copy(text, tag) {
    try {
      await navigator.clipboard.writeText(text)
    } catch {
      const ta = document.createElement('textarea')
      ta.value = text
      ta.style.position = 'fixed'
      ta.style.opacity = '0'
      document.body.appendChild(ta)
      ta.select()
      document.execCommand('copy')
      ta.remove()
    }
    setCopied(tag)
    setTimeout(() => setCopied(''), 1600)
  }

  function addFriend() {
    setFriends((fs) => [...fs, blankFriend(fs[fs.length - 1])])
    setIdx(friends.length)
    setSelected(null)
    setDirty(true)
  }

  function removeFriend() {
    if (!window.confirm(`確定要刪除「${friend.name || '未命名'}」的信嗎？`)) return
    setFriends((fs) => fs.filter((_, i) => i !== idx))
    setIdx(Math.max(0, idx - 1))
    setSelected(null)
    setDirty(true)
  }

  async function loadExample() {
    const ex = await (await fetch('/friends.example.json')).json()
    setFriends(ex)
    setIdx(0)
    setDirty(true)
  }

  // ── 貼紙 ──
  function addDecoration(src, ratio = 1) {
    const decos = friend.decorations || []
    const w = 56
    const h = Math.round(w * ratio)
    let x = 34 + ((decos.length * 46) % 330)
    let y = 26
    if (metrics) [x, y] = constrain(x, y, w / 2, h / 2, metrics.content, CARD_UNITS, metrics.H)
    const z = decos.reduce((m, d) => Math.max(m, d.z || 0), 0) + 1
    update({ decorations: [...decos, { src, x, y, w, h, rotation: 0, z, anchor: 'top' }] })
    setSelected(decos.length)
    setPreview(false)
    // 貼紙庫在卡片下方：加完貼紙捲回卡片頂端，方便直接拖曳
    requestAnimationFrame(() => innerRef.current?.scrollIntoView({ block: 'start', behavior: 'smooth' }))
  }

  function removeDecoration(i) {
    update({ decorations: friend.decorations.filter((_, j) => j !== i) })
    setSelected(null)
  }

  function restack(i, toTop) {
    const zs = friend.decorations.map((d) => d.z || 0)
    const z = toTop ? Math.max(...zs) + 1 : Math.min(...zs) - 1
    update({ decorations: friend.decorations.map((d, j) => (j === i ? { ...d, z } : d)) })
  }

  async function pickFile(e, kind) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setCropping({ kind, src: await readFileAsDataUrl(file) })
  }

  function onCropped(dataUrl) {
    const { kind } = cropping
    setCropping(null)
    if (kind === 'photo') return update({ photo: dataUrl })
    const id = 'img' + Date.now().toString(36)
    const im = new Image()
    im.onload = () => {
      setFriends((fs) =>
        fs.map((f, i) => (i === idx ? { ...f, uploadedImages: [...(f.uploadedImages || []), { id, dataUrl }] } : f)),
      )
      addDecoration('upload:' + id, im.naturalHeight / im.naturalWidth)
    }
    im.src = dataUrl
  }

  // ── Canva 卡片圖 ──
  const [pageMsg, setPageMsg] = useState('')
  async function addPages(e) {
    const files = [...(e.target.files || [])].sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }))
    e.target.value = ''
    if (!files.length) return
    setPageMsg(`處理中…（${files.length} 張）`)
    const added = []
    for (const file of files) added.push({ dataUrl: await cardFileToDataUrl(file) })
    update({ pages: [...(friend.pages || []), ...added] })
    setPageMsg('')
  }
  async function setGift(e) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (file) update({ gift: { dataUrl: await giftFileToDataUrl(file) } })
  }
  function movePage(i, d) {
    const pages = [...friend.pages]
    ;[pages[i], pages[i + d]] = [pages[i + d], pages[i]]
    update({ pages })
  }
  const kb = (dataUrl) => Math.round((dataUrl.length * 3) / 4 / 1024)

  function removeUpload(id) {
    update({
      uploadedImages: friend.uploadedImages.filter((im) => im.id !== id),
      decorations: friend.decorations.filter((d) => d.src !== 'upload:' + id),
    })
    setSelected(null)
  }

  // ── 畫面 ──
  if (!friends) return <p className="ed-loading">載入中…</p>

  return (
    <div className="ed">
      <header className="ed-top">
        <h1>💌 信件編輯器</h1>
        <span className="ed-save-msg">{dirty ? '● 尚未儲存' : saveMsg}</span>
        <button type="button" className="btn primary" onClick={save} disabled={!dirty}>
          儲存（Ctrl+S）
        </button>
        <button type="button" className="btn" onClick={openSync}>試算表同步設定</button>
        <button type="button" className="btn primary" onClick={saveAndBuild} disabled={!!build?.busy}>
          {build?.busy ? '加密中…' : '存檔並加密'}
        </button>
      </header>

      {sync && (
        <div className="ed-modal" onClick={() => setSync(null)}>
          <div className="ed-modal-box" onClick={(e) => e.stopPropagation()}>
            <h2>試算表同步設定</h2>
            <p>狀態：{sync.hasKey ? '✅ 已設定管理金鑰' : '⚠ 還沒設定'}</p>
            <ol className="muted">
              <li>打開你的 Google 試算表，「擴充功能 → Apps Script」，貼上最新的 <b>apps-script/Code.gs</b>。</li>
              <li>上方選 <b>setup</b>，按「執行」；再選 <b>makeAdminKey</b> 按「執行」，在下方「執行記錄」複製那一長串金鑰。</li>
              <li>「部署 → 管理部署作業 → 編輯 → 新版本 → 部署」。</li>
              <li>把金鑰貼在下面，按「存起來」。</li>
            </ol>
            <input value={sync.input} onChange={(e) => setSync({ ...sync, input: e.target.value })} placeholder="貼上管理金鑰" autoComplete="off" spellCheck="false" />
            {sync.msg && <p>{sync.msg}</p>}
            <div className="ed-row">
              <button type="button" className="btn primary" disabled={!sync.input.trim()} onClick={saveKey}>存起來</button>
              <button type="button" className="btn" onClick={() => setSync(null)}>關閉</button>
            </div>
          </div>
        </div>
      )}

      {build && !build.busy && (
        <div className="ed-modal" onClick={() => setBuild(null)}>
          <div className="ed-modal-box" onClick={(e) => e.stopPropagation()}>
            <h2>{build.ok ? '✅ 加密完成' : '❌ 加密沒有成功'}</h2>
            <pre className="ed-out">{build.output}</pre>
            {build.ok && (
              <>
                <ul className="ed-check">
                  <li className={build.check.missing.length ? 'bad' : 'good'}>
                    {build.check.missing.length
                      ? `⚠ .gitignore 少了：${build.check.missing.join('、')}。先不要推上去，請告訴我。`
                      : '✔ 密碼表、原始圖片（friends.local.json、*.local.tsv）已被擋住，不會被推上網'}
                  </li>
                  <li className="good">✔ 加密檔共 {build.check.letters} 封，在 public/letters/（這些才會上網）</li>
                </ul>
                <p className="muted">下一步：打開 GitHub Desktop，左邊會列出變動的檔案，確認只有 <b>public/letters</b> 裡的加密檔，按 Commit，再按 Push origin。約 1 分鐘後網站更新。</p>
              </>
            )}
            <button type="button" className="btn primary" onClick={() => setBuild(null)}>關閉</button>
          </div>
        </div>
      )}

      <aside className="ed-list">
        {friends.map((f, i) => (
          <button
            key={i}
            type="button"
            className={'ed-friend' + (i === idx ? ' active' : '')}
            onClick={() => { setIdx(i); setSelected(null) }}
          >
            {f.name || '（未命名）'}
            {f.season === 'ny' && <span title="跨年版"> 🎆</span>}
            {f.circle === 'online' && <span title="網友：回禮會上鎖"> 🌐</span>}
            {f.passphrase && <span title="有通關密語彩蛋"> 🔐</span>}
          </button>
        ))}
        <button type="button" className="btn" onClick={addFriend}>＋ 新增朋友</button>
        {!fileExists && friends.length === 0 && (
          <div className="ed-empty">
            <p>還沒有 friends.local.json。新增第一位朋友後按「儲存」就會自動建立。</p>
            <button type="button" className="btn" onClick={loadExample}>載入 3 封測試範例</button>
          </div>
        )}
      </aside>

      {friend && (
        <section className="ed-form">
          <label>收信人名字<input value={friend.name} onChange={(e) => update({ name: e.target.value })} /></label>

          <fieldset>
            <legend>這封信是哪一季</legend>
            <div className="rm-tabs ed-circle">
              <button type="button" className={(friend.season || 'xmas') === 'xmas' ? 'on' : ''} onClick={() => update({ season: 'xmas' })}>🎄 聖誕</button>
              <button type="button" className={friend.season === 'ny' ? 'on' : ''} onClick={() => update({ season: 'ny' })}>🎆 跨年</button>
            </div>
            <p className="muted">
              {friend.season === 'ny'
                ? '開場是城市天台看煙火，回禮放在跨年房間（願望籤、氣球、鞭炮、相框）。他可以去聖誕房間參觀，但不能在那裡放東西。'
                : '開場是雪夜小屋，回禮放在聖誕房間（禮物盒、吊飾、襪子、畫框）。'}
            </p>
          </fieldset>

          <fieldset>
            <legend>這位是誰</legend>
            <div className="rm-tabs ed-circle">
              <button type="button" className={(friend.circle || 'real') === 'real' ? 'on' : ''} onClick={() => update({ circle: 'real' })}>現實朋友</button>
              <button type="button" className={friend.circle === 'online' ? 'on' : ''} onClick={() => update({ circle: 'online' })}>網友</button>
            </div>
            <p className="muted">
              {friend.circle === 'online'
                ? '他放進房間的回禮會上鎖：畫框打馬賽克，其他點不開，要輸入解鎖碼才看得到內容和照片。'
                : '他放進房間的回禮，大家都直接看得到。'}
            </p>
          </fieldset>

          <fieldset>
            <legend>卡片圖（Canva 匯出的 PNG／JPG／GIF）</legend>
            {(friend.pages || []).map((p, i) => (
              <div key={i} className="ed-row ed-page">
                <img className="ed-page-thumb" src={p.dataUrl} alt="" />
                <span className="muted">第 {i + 1} 頁・{kb(p.dataUrl)} KB</span>
                <button type="button" className="btn" disabled={i === 0} onClick={() => movePage(i, -1)} aria-label="往前移">↑</button>
                <button type="button" className="btn" disabled={i === friend.pages.length - 1} onClick={() => movePage(i, 1)} aria-label="往後移">↓</button>
                <button type="button" className="btn danger" onClick={() => update({ pages: friend.pages.filter((_, j) => j !== i) })}>刪除</button>
              </div>
            ))}
            <label className="btn primary">
              ＋ 上傳卡片圖（可一次選多張，依檔名排序）
              <input type="file" accept="image/png,image/jpeg,image/webp,image/gif" multiple hidden onChange={addPages} />
            </label>
            {pageMsg && <p className="muted">{pageMsg}</p>}
          </fieldset>

          <fieldset>
            <legend>小禮物（看完卡片後從禮物盒彈出來。PNG／WebP 可去背；JPG 會是方形的）</legend>
            {friend.gift?.dataUrl && (
              <div className="ed-row ed-page">
                <img className="ed-page-thumb" src={friend.gift.dataUrl} alt="" style={{ background: '#ddd' }} />
                <span className="muted">{kb(friend.gift.dataUrl)} KB</span>
                <button type="button" className="btn danger" onClick={() => update({ gift: undefined })}>刪除</button>
              </div>
            )}
            <label className="btn primary">
              {friend.gift?.dataUrl ? '換一個小禮物' : '＋ 上傳小禮物'}
              <input type="file" accept="image/png,image/webp,image/gif,image/jpeg" hidden onChange={setGift} />
            </label>
          </fieldset>

          <details className="ed-fallback" open={!(friend.pages || []).length}>
            <summary>不用 Canva 時：在這裡打字、放照片、排貼紙</summary>
          <label>
            信件內容
            <textarea rows={12} value={friend.letter} onChange={(e) => update({ letter: e.target.value })} />
          </label>
          <div className="ed-row">
            <label>署名<input value={friend.signature} onChange={(e) => update({ signature: e.target.value })} /></label>
            <label>日期<input value={friend.date} placeholder="2026-12-31" onChange={(e) => update({ date: e.target.value })} /></label>
          </div>

          <fieldset>
            <legend>照片框（可不放）</legend>
            {friend.photo ? (
              <div className="ed-row">
                <img className="ed-thumb" src={friend.photo} alt="" />
                <label className="btn">換一張<input type="file" accept="image/*" hidden onChange={(e) => pickFile(e, 'photo')} /></label>
                <button type="button" className="btn" onClick={() => update({ photo: '' })}>移除照片</button>
              </div>
            ) : (
              <label className="btn">上傳照片<input type="file" accept="image/*" hidden onChange={(e) => pickFile(e, 'photo')} /></label>
            )}
          </fieldset>
          </details>

          <fieldset>
            <legend>通關密語彩蛋（可留空）</legend>
            <label>
              通關密語
              <input value={friend.passphrase || ''} placeholder="留空＝這封信沒有彩蛋" onChange={(e) => update({ passphrase: e.target.value })} />
            </label>
            {friend.passphrase && (
              <>
                <label>
                  提示（會直接顯示在密語畫面上，留空就不顯示）
                  <input value={friend.eggHint || ''} placeholder="例：我們第一次見面的那個地方" onChange={(e) => update({ eggHint: e.target.value })} />
                </label>
                <label>
                  答對後出現的那句話
                  <textarea rows={2} value={friend.eggContent || ''} onChange={(e) => update({ eggContent: e.target.value })} />
                </label>
              </>
            )}
            <p className="muted">比對時會忽略所有空白、全形半形、英文大小寫。</p>
          </fieldset>

          <fieldset>
            <legend>密碼</legend>
            {friend.password ? (
              <div className="ed-row">
                <code className="ed-pw">{friend.password}</code>
                <button type="button" className="btn primary" onClick={() => copy(friend.password, 'pw')}>
                  {copied === 'pw' ? '✓ 已複製' : '複製密碼'}
                </button>
                <button type="button" className="btn" onClick={() => copy(linkFor(friend), 'link')}>
                  {copied === 'link' ? '✓ 已複製' : '複製連結'}
                </button>
                <button type="button" className="btn" onClick={() => copy(`${linkFor(friend)}\n密碼：${friend.password}`, 'both')}>
                  {copied === 'both' ? '✓ 已複製' : '連結＋密碼'}
                </button>
                <button
                  type="button"
                  className="btn"
                  onClick={() => window.confirm('清空後，下次加密會產生新密碼，舊密碼就打不開了。確定？') && update({ password: '' })}
                >
                  重新產生
                </button>
              </div>
            ) : (
              <p className="muted">（加密時自動產生）</p>
            )}
          </fieldset>

          <button type="button" className="btn danger" onClick={removeFriend}>刪除這封信</button>
        </section>
      )}

      {friend && !!friend.pages?.length && (
        <section className="ed-preview">
          <p className="muted">朋友拆信後看到的樣子</p>
          <CardPages pages={friend.pages} name={friend.name} />
        </section>
      )}

      {friend && !friend.pages?.length && (
        <section className="ed-preview">
          <div className="ed-tabs">
            <button type="button" className={'btn' + (!preview ? ' primary' : '')} onClick={() => setPreview(false)}>✋ 排貼紙</button>
            <button type="button" className={'btn' + (preview ? ' primary' : '')} onClick={() => { setPreview(true); setSelected(null) }}>
              👀 朋友看到的樣子
            </button>
          </div>

          <div className="ed-card">
            <Card letter={friend} showDecorations={preview} ref={innerRef} contentRef={contentRef}>
              {!preview && metrics && (
                <DecorationLayer
                  decorations={friend.decorations || []}
                  uploadedImages={friend.uploadedImages}
                  widthPx={metrics.widthPx}
                  H={metrics.H}
                  content={metrics.content}
                  selected={selected}
                  onSelect={setSelected}
                  onChange={(decorations) => update({ decorations })}
                />
              )}
            </Card>
          </div>

          {selected != null && !preview && (
            <div className="ed-sel">
              <span>已選取貼紙：</span>
              <button type="button" className="btn" onClick={() => restack(selected, true)}>移到最上層</button>
              <button type="button" className="btn" onClick={() => restack(selected, false)}>移到最下層</button>
              <button type="button" className="btn danger" onClick={() => removeDecoration(selected)}>刪除（Delete）</button>
            </div>
          )}

          <div className="ed-stickers">
            <h3>貼紙庫 <span className="muted">點一下加到卡片上，再拖到想放的位置</span></h3>
            <input className="ed-search" type="search" placeholder="搜尋貼紙，例如：貓、蛋糕、snow" value={query} onChange={(e) => setQuery(e.target.value)} />
            {!query && (
              <div className="ed-cats">
                {[...CATEGORIES, ...[...new Set(stickers.map((s) => s.cat))].filter((c) => !CATEGORIES.some(([k]) => k === c)).map((c) => [c, '📁 ' + c])]
                  .filter(([k]) => stickers.some((s) => s.cat === k))
                  .map(([k, label]) => (
                    <button key={k} type="button" className={'ed-cat' + (cat === k ? ' active' : '')} onClick={() => setCat(k)}>
                      {label} <span className="muted">{stickers.filter((s) => s.cat === k).length}</span>
                    </button>
                  ))}
              </div>
            )}
            <div className="ed-grid ed-library">
              {stickers
                .filter((s) => (query ? (s.name + ' ' + s.en).toLowerCase().includes(query.trim().toLowerCase()) : s.cat === cat))
                .map((s) => (
                  <button key={s.src} type="button" className="ed-sticker" title={s.name} onClick={() => addDecoration(s.src)}>
                    <img src={s.src} alt={s.name} loading="lazy" />
                  </button>
                ))}
            </div>
            <h3>我上傳的圖片 <span className="muted">只放進這封信，會跟信一起加密</span></h3>
            <div className="ed-grid">
              {(friend.uploadedImages || []).map((im) => (
                <div key={im.id} className="ed-upload">
                  <button type="button" className="ed-sticker" onClick={() => addDecoration('upload:' + im.id)}>
                    <img src={resolveSrc('upload:' + im.id, friend.uploadedImages)} alt="" />
                  </button>
                  <button type="button" className="ed-x" title="刪除這張圖" onClick={() => removeUpload(im.id)}>×</button>
                </div>
              ))}
              <label className="ed-sticker ed-add" title="上傳圖片">
                ＋<input type="file" accept="image/*" hidden onChange={(e) => pickFile(e, 'sticker')} />
              </label>
            </div>
          </div>
        </section>
      )}

      {cropping && (
        <ImageCropper
          src={cropping.src}
          aspect={cropping.kind === 'photo' ? 4 / 3 : undefined}
          maxSide={cropping.kind === 'photo' ? 1200 : 600}
          title={cropping.kind === 'photo' ? '裁切照片（4:3）' : '裁切貼紙圖片'}
          onDone={onCropped}
          onCancel={() => setCropping(null)}
        />
      )}
    </div>
  )
}
