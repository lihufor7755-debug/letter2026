import { lazy, Suspense, useCallback, useEffect, useState } from 'react'
import { deriveFromPassword, decryptJson, PASSWORD_PATTERN } from './lib/letterCrypto.js'
import Letter from './Letter.jsx'
import { track } from './lib/track.js'
import * as music from './lib/music.js'
import MusicButton from './MusicButton.jsx'

// 開場動畫（含 GSAP）延後載入，讓密碼頁開得快
const loadOpening = () => import('./Opening.jsx')
const Opening = lazy(loadOpening)

// 信封配色：每次開信隨機一組（A 經典紅白、C 冬夜、D 粉嫩）
const PALETTES = ['classic', 'night', 'pink']
const reducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

// 記住我：把密碼存在這台裝置的瀏覽器，下次打開連結自動解鎖
const REMEMBER_KEY = 'letter2026.pw'
const store = {
  get: () => { try { return localStorage.getItem(REMEMBER_KEY) } catch { return null } },
  set: (pw) => { try { localStorage.setItem(REMEMBER_KEY, pw) } catch { /* 無痕模式等情況：略過 */ } },
  clear: () => { try { localStorage.removeItem(REMEMBER_KEY) } catch { /* 略過 */ } },
}

export default function App() {
  const [password, setPassword] = useState('')
  const [status, setStatus] = useState('idle') // idle | working | wrong | error
  const [letter, setLetter] = useState(null)
  const [opening, setOpening] = useState(false)
  const [remember, setRemember] = useState(true)
  const endOpening = useCallback(() => setOpening(false), [])

  // 瀏覽器／手機的「上一頁」→ 回到輸入密碼畫面
  useEffect(() => {
    const onPop = () => {
      setLetter(null)
      setOpening(false)
      music.stop()
      delete document.documentElement.dataset.palette
      setPassword('')
      setStatus('idle')
    }
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [])

  // 記住過的裝置：打開頁面就自動解鎖
  useEffect(() => {
    const saved = store.get()
    if (saved) {
      setPassword(saved)
      unlockWith(saved, { auto: true })
    }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  function unlock(e) {
    e.preventDefault()
    music.unlock() // 必須在點擊當下：iPhone 才肯出聲
    unlockWith(password.trim())
  }

  async function unlockWith(pw, { auto = false } = {}) {
    if (!PASSWORD_PATTERN.test(pw)) {
      setStatus('wrong')
      return
    }
    setStatus('working')
    loadOpening() // 算密碼的同時先下載動畫
    try {
      const { id, key } = await deriveFromPassword(pw)
      const res = await fetch(`letters/${id}.json`, { cache: 'no-store' })
      if (!res.ok) {
        if (auto && res.status === 404) {
          store.clear() // 記住的密碼已失效（例如重新產生過），回到輸入畫面
          setPassword('')
          setStatus('idle')
          return
        }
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
      if (auto || remember) store.set(pw)
      else store.clear()
      document.documentElement.dataset.palette = PALETTES[Math.floor(Math.random() * PALETTES.length)]
      setOpening(!reducedMotion())
      setLetter({ id, ...data })
      setStatus('idle')
      history.pushState({ letter: true }, '')
      window.scrollTo(0, 0)
      track(id, 'opened')
      music.start()
    } catch (err) {
      console.error(err)
      setStatus('error')
    }
  }

  if (letter)
    return (
      <>
        <MusicButton />
        <Letter
          letter={letter}
          onBack={() => history.back()}
          remembered={!!store.get()}
          onForget={() => {
            store.clear()
            history.back()
          }}
        />
        {opening && (
          <Suspense fallback={<div className="opening" />}>
            <Opening name={letter.name} onDone={endOpening} />
          </Suspense>
        )}
      </>
    )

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
          <label className="gate-remember">
            <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} />
            記住我（這台裝置下次不用再輸入）
          </label>
        </form>
        <p className="gate-msg" role="status" aria-live="polite">
          {status === 'wrong' && '密碼不對喔，請確認大小寫再試一次。'}
          {status === 'error' && '連線好像出了問題，請稍後再試。'}
        </p>
      </div>
    </main>
  )
}
