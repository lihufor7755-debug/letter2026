import { useEffect, useState } from 'react'
import { deriveFromPassword, decryptJson, PASSWORD_PATTERN } from './lib/letterCrypto.js'
import Letter from './Letter.jsx'
import { track } from './lib/track.js'

export default function App() {
  const [password, setPassword] = useState('')
  const [status, setStatus] = useState('idle') // idle | working | wrong | error
  const [letter, setLetter] = useState(null)

  // 瀏覽器／手機的「上一頁」→ 回到輸入密碼畫面
  useEffect(() => {
    const onPop = () => {
      setLetter(null)
      setPassword('')
      setStatus('idle')
    }
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [])

  async function unlock(e) {
    e.preventDefault()
    const pw = password.trim()
    if (!PASSWORD_PATTERN.test(pw)) {
      setStatus('wrong')
      return
    }
    setStatus('working')
    try {
      const { id, key } = await deriveFromPassword(pw)
      const res = await fetch(`letters/${id}.json`, { cache: 'no-store' })
      if (!res.ok) {
        setStatus(res.status === 404 ? 'wrong' : 'error')
        return
      }
      let file
      try {
        file = await res.json()
      } catch {
        setStatus('wrong') // 某些主機對不存在的檔案回傳 HTML 而非 404
        return
      }
      const data = await decryptJson(key, file)
      setLetter({ id, ...data })
      setStatus('idle')
      history.pushState({ letter: true }, '')
      window.scrollTo(0, 0)
      track(id, 'opened')
    } catch (err) {
      console.error(err)
      setStatus('error')
    }
  }

  if (letter) return <Letter letter={letter} onBack={() => history.back()} />

  return (
    <main className="gate">
      <div className="gate-card">
        <div className="gate-icon" aria-hidden="true">💌</div>
        <h1>有一封信在等你</h1>
        <p className="gate-hint">請輸入你收到的 8 碼密碼</p>
        <form onSubmit={unlock}>
          <input
            type="text"
            inputMode="text"
            autoComplete="off"
            autoCapitalize="off"
            autoCorrect="off"
            spellCheck="false"
            maxLength={8}
            value={password}
            onChange={(e) => {
              setPassword(e.target.value)
              if (status === 'wrong' || status === 'error') setStatus('idle')
            }}
            aria-label="密碼"
            placeholder="••••••••"
            disabled={status === 'working'}
          />
          <button type="submit" disabled={status === 'working' || password.trim().length === 0}>
            {status === 'working' ? '拆信中…' : '打開'}
          </button>
        </form>
        <p className="gate-msg" role="status" aria-live="polite">
          {status === 'wrong' && '密碼不對喔，請確認大小寫再試一次。'}
          {status === 'error' && '連線好像出了問題，請稍後再試。'}
        </p>
      </div>
    </main>
  )
}
