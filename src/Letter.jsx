import { useState } from 'react'
import { track } from './lib/track.js'
import Egg from './Egg.jsx'
import Card from './Card.jsx'
import CardPages from './CardPages.jsx'

export default function Letter({ letter, onBack, remembered, onForget }) {
  const [receipt, setReceipt] = useState('idle') // idle | sending | sent | failed

  async function report() {
    setReceipt('sending')
    setReceipt((await track(letter.id, 'received')) ? 'sent' : 'failed')
  }

  return (
    <main className="letter-wrap">
      <button type="button" className="back" onClick={onBack}>← 返回</button>
      {letter.pages?.length ? <CardPages pages={letter.pages} name={letter.name} /> : <Card letter={letter} />}
      {letter.egg && <Egg letterId={letter.id} egg={letter.egg} />}
      <div className="receipt">
        {receipt === 'sent' ? (
          <p className="receipt-done">已經告訴寄信人你收到了，謝謝 💌</p>
        ) : (
          <button type="button" onClick={report} disabled={receipt === 'sending'}>
            {receipt === 'sending' ? '送出中…' : '回報已收到'}
          </button>
        )}
        {receipt === 'failed' && <p className="receipt-fail">沒有送出去，請檢查網路後再按一次。</p>}
      </div>
      {remembered && (
        <button type="button" className="forget" onClick={onForget}>在這台裝置忘記我</button>
      )}
    </main>
  )
}
