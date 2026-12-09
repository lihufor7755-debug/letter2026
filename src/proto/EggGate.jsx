// 通關密語：有密語的人，禮物要先答對才拆得開。答案本身不在信件檔裡，答對才解得開那句話。
import { useState } from 'react'
import { decryptJson, deriveEggKey, normalizePassphrase } from '../lib/letterCrypto.js'

export default function EggGate({ letterId, egg, hint, onSolved }) {
  const [answer, setAnswer] = useState('')
  const [state, setState] = useState('idle') // idle | checking | wrong | solved
  const [secret, setSecret] = useState('')
  const [shake, setShake] = useState(0)

  async function check(e) {
    e.preventDefault()
    if (!normalizePassphrase(answer)) return
    setState('checking')
    try {
      const { text } = await decryptJson(await deriveEggKey(answer, letterId), egg)
      setSecret(text)
      setState('solved')
    } catch {
      setState('wrong')
      setShake((n) => n + 1)
    }
  }

  if (state === 'solved')
    return (
      <div className="eg-wrap">
        <p className="eg-title">🔓 答對了</p>
        <p className="eg-secret">{secret}</p>
        <button type="button" className="ub-done" onClick={onSolved}>收下禮物</button>
      </div>
    )

  return (
    <div className="eg-wrap">
      <p className="eg-title">這個禮物上了鎖</p>
      <p className="eg-hint">輸入只有我們知道的通關密語</p>
      {hint && <p className="eg-clue">💡 {hint}</p>}
      <form key={shake} className={'lt-tag eg-form' + (shake ? ' lt-shake' : '')} onSubmit={check}>
        <input
          value={answer}
          onChange={(e) => { setAnswer(e.target.value); if (state === 'wrong') setState('idle') }}
          aria-label="通關密語"
          autoComplete="off"
          disabled={state === 'checking'}
        />
        <p className={'lt-msg' + (state === 'wrong' ? ' lt-bad' : '')}>
          {state === 'wrong' ? '不對喔，再想想' : '大小寫、空格都沒關係'}
        </p>
        <button type="submit" disabled={state === 'checking' || !answer.trim()}>解鎖</button>
      </form>
    </div>
  )
}
