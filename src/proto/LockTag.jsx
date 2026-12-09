// 【暫時】信箱上的密碼吊牌：開場鏡頭停在信箱時出現，輸入密碼解開掛鎖
import { useState } from 'react'

const STORE_KEY = 'letter2026.pw' // 和正式網站的「記住我」同一個

export default function LockTag({ onUnlock }) {
  const [pw, setPw] = useState(() => {
    try { return localStorage.getItem(STORE_KEY) || '' } catch { return '' }
  })
  const [status, setStatus] = useState('idle') // idle | working | wrong | error
  const [shake, setShake] = useState(0)

  async function submit(e) {
    e.preventDefault()
    setStatus('working')
    const result = await onUnlock(pw.trim())
    if (result === 'ok') {
      try { localStorage.setItem(STORE_KEY, pw.trim()) } catch { /* 略過 */ }
      return
    }
    setStatus(result)
    setShake((n) => n + 1)
  }

  const msg = {
    idle: '輸入卡片上的 8 位密碼',
    working: '開鎖中…',
    wrong: '密碼好像不對，再試一次',
    error: '連線有點問題，再試一次',
  }[status]

  return (
    <form key={shake} className={'lt-tag' + (shake ? ' lt-shake' : '')} onSubmit={submit}>
      <span className="lt-hole" />
      <p className="lt-title">這個信箱上了鎖</p>
      <p className={'lt-msg' + (status === 'wrong' || status === 'error' ? ' lt-bad' : '')}>{msg}</p>
      <input
        value={pw}
        onChange={(e) => setPw(e.target.value)}
        maxLength={8}
        autoComplete="off"
        autoCapitalize="off"
        autoCorrect="off"
        spellCheck="false"
        inputMode="text"
        aria-label="密碼"
        disabled={status === 'working'}
      />
      <button type="submit" disabled={status === 'working' || pw.trim().length !== 8}>開鎖</button>
    </form>
  )
}
