// 你自己的房間：和朋友看到的那間一模一樣，只是看得到全部（含被隱藏的回禮）、所有悄悄話和名單。
// 要管理金鑰才進得來；金鑰記在這台裝置（localStorage），朋友沒有金鑰看不到任何東西。
import { useCallback, useEffect, useState } from 'react'
import config from '../tracking-config.json'
import Room from '../proto/Room.jsx'

const KEY = 'letter2026.adminKey'

export default function Lobby() {
  const [key, setKey] = useState(() => { try { return localStorage.getItem(KEY) || '' } catch { return '' } })
  const [input, setInput] = useState('')
  const [data, setData] = useState(null)
  const [state, setState] = useState('idle') // idle | loading | bad | error

  const load = useCallback(async (k) => {
    setState('loading')
    try {
      const res = await fetch(`${config.endpoint}?action=lobby&key=${encodeURIComponent(k)}`, { cache: 'no-store' })
      const d = await res.json()
      if (d.error === 'forbidden') {
        try { localStorage.removeItem(KEY) } catch { /* 略過 */ }
        setKey('')
        return setState('bad')
      }
      setData(d)
      setState('idle')
      try { localStorage.setItem(KEY, k) } catch { /* 略過 */ }
      setKey(k)
    } catch {
      setState('error')
    }
  }, [])

  useEffect(() => { if (key && !data) load(key) }, [key, data, load])

  if (!key)
    return (
      <div className="lb-gate">
        <h1>我的房間</h1>
        <p className="lb-sub">只有你進得來</p>
        <form onSubmit={(e) => { e.preventDefault(); load(input.trim()) }}>
          <input value={input} onChange={(e) => setInput(e.target.value)} placeholder="貼上管理金鑰" autoComplete="off" spellCheck="false" />
          <button type="submit" disabled={!input.trim() || state === 'loading'}>{state === 'loading' ? '…' : '進去'}</button>
        </form>
        {state === 'bad' && <p className="lb-bad">金鑰不對。如果你重新執行過 makeAdminKey，請用新的那一串。</p>}
        {state === 'error' && <p className="lb-bad">連不上試算表。確認 Apps Script 已經重新部署成新版本。</p>}
      </div>
    )

  if (!data) return <p className="lb-loading">載入中…</p>

  return (
    <>
      <Room owner authKey={key} data={data} onRefresh={() => load(key)} />
      <button
        type="button"
        className="lb-out"
        onClick={() => { try { localStorage.removeItem(KEY) } catch { /* 略過 */ } setKey(''); setData(null) }}
      >
        登出
      </button>
    </>
  )
}
