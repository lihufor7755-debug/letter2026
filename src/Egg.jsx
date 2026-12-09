import { useState } from 'react'
import { deriveEggKey, decryptJson, normalizePassphrase } from './lib/letterCrypto.js'

// 通關密語彩蛋：答對才解得開藏起來的那句話。答案本身不在信件檔裡。
export default function Egg({ letterId, egg }) {
  const [answer, setAnswer] = useState('')
  const [state, setState] = useState('idle') // idle | checking | wrong | solved
  const [secret, setSecret] = useState('')

  async function check(e) {
    e.preventDefault()
    if (!normalizePassphrase(answer)) return
    setState('checking')
    try {
      const { text } = await decryptJson(await deriveEggKey(answer, letterId), egg)
      setSecret(text)
      setState('solved')
      const confetti = (await import('canvas-confetti')).default
      if (!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
        confetti({ particleCount: 140, spread: 80, origin: { y: 0.7 } })
        setTimeout(() => confetti({ particleCount: 80, spread: 120, origin: { y: 0.6 } }), 350)
      }
    } catch {
      setState('wrong')
    }
  }

  if (state === 'solved')
    return (
      <section className="egg egg-solved" aria-live="polite">
        <p className="egg-label">🔓 答對了！</p>
        <p className="egg-secret">{secret}</p>
      </section>
    )

  return (
    <section className="egg">
      <p className="egg-label">🔐 這封信還藏了一句話</p>
      <p className="egg-hint">輸入只有我們知道的通關密語</p>
      <form onSubmit={check} className={state === 'wrong' ? 'shake' : ''} onAnimationEnd={(e) => e.currentTarget.classList.remove('shake')}>
        <input
          type="text"
          value={answer}
          onChange={(e) => {
            setAnswer(e.target.value)
            if (state === 'wrong') setState('idle')
          }}
          aria-label="通關密語"
          autoComplete="off"
          disabled={state === 'checking'}
        />
        <button type="submit" disabled={state === 'checking' || !answer.trim()}>
          {state === 'checking' ? '…' : '解鎖'}
        </button>
      </form>
      <p className="egg-msg" role="status">{state === 'wrong' && '不對喔，再想想 🤔'}</p>
    </section>
  )
}
