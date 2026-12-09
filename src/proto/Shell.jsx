// 整個體驗的外框：開始按鈕（同時解鎖音樂）、跳過、重播
import { useCallback, useState } from 'react'
import * as music from '../lib/music.js'
import MusicButton from '../MusicButton.jsx'
import Scene from './ProtoB.jsx'

export default function Shell() {
  const [run, setRun] = useState(0) // 0 = 還沒開始；每次重播 +1
  const [skipped, setSkipped] = useState(false)
  const hideSkip = useCallback(() => setSkipped(true), [])

  const begin = useCallback(() => {
    music.unlock()
    music.start()
    setSkipped(false)
    setRun((n) => n + 1)
  }, [])

  return (
    <div className="proto">
      {run > 0 && <Scene key={run} skipped={skipped} onReplay={begin} onIntroEnd={hideSkip} />}
      {run === 0 && (
        <div className="proto-start">
          <p className="proto-tag">有一封信給你</p>
          <button type="button" onClick={begin}>▶ 打開</button>
          <p className="proto-hint">建議開聲音、直式手機觀看</p>
        </div>
      )}
      {run > 0 && !skipped && (
        <button type="button" className="proto-skip" onClick={() => setSkipped(true)}>跳過 ›</button>
      )}
      {run > 0 && <MusicButton />}
    </div>
  )
}
