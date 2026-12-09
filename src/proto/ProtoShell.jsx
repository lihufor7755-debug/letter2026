// 【暫時】開場試做的外框：開始按鈕（同時解鎖音樂）、跳過、重播
// 選定之後，這個檔案會被正式的開場流程取代。
import { useCallback, useState } from 'react'
import * as music from '../lib/music.js'
import MusicButton from '../MusicButton.jsx'

export default function ProtoShell({ label, Scene }) {
  const [run, setRun] = useState(0) // 0 = 還沒開始；每次重播 +1
  const [skipped, setSkipped] = useState(false)
  const [done, setDone] = useState(false)

  const hideSkip = useCallback(() => setSkipped(true), [])

  function begin() {
    music.unlock()
    music.start()
    setDone(false)
    setSkipped(false)
    setRun((n) => n + 1)
  }

  return (
    <div className="proto">
      {run > 0 && <Scene key={run} skipped={skipped} onDone={() => setDone(true)} onReplay={begin} onIntroEnd={hideSkip} />}
      {run === 0 && (
        <div className="proto-start">
          <p className="proto-tag">開場試做 {label}</p>
          <button type="button" onClick={begin}>▶ 開始</button>
          <p className="proto-hint">建議開聲音、直式手機觀看</p>
        </div>
      )}
      {run > 0 && !done && !skipped && (
        <button type="button" className="proto-skip" onClick={() => setSkipped(true)}>跳過 ›</button>
      )}
      {done && (
        <div className="proto-end">
          <p>（這裡之後會接到「拆信」畫面）</p>
          <button type="button" onClick={begin}>↻ 再看一次</button>
          <a href={label === 'A' ? 'proto-b.html' : 'proto-a.html'}>去看 {label === 'A' ? 'B' : 'A'} →</a>
        </div>
      )}
      {run > 0 && <MusicButton />}
    </div>
  )
}
