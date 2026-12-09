import { useState } from 'react'
import { track } from './lib/track.js'
import Egg from './Egg.jsx'

// 卡片固定排版：上方收信人名字、中間內文、下方署名＋日期
// 暫時做法：內文只支援純文字＋換行；字體與裝飾在後續階段加上。
export default function Letter({ letter, onBack }) {
  const [receipt, setReceipt] = useState('idle') // idle | sending | sent | failed

  async function report() {
    setReceipt('sending')
    setReceipt((await track(letter.id, 'received')) ? 'sent' : 'failed')
  }

  return (
    <main className="letter-wrap">
      <button type="button" className="back" onClick={onBack}>← 返回</button>
      <article className="letter">
        <h1 className="letter-to">{letter.name}</h1>
        <div className="letter-body">{letter.letter}</div>
        <footer className="letter-sign">
          <div>{letter.signature}</div>
          <div className="letter-date">{letter.date}</div>
        </footer>
      </article>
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
    </main>
  )
}
