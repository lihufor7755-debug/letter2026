import { useEffect, useState } from 'react'
import * as music from './lib/music.js'

// 右上角的喇叭：播放中顯示 🔊，按了靜音；沒在播顯示 🔇，按了播放
export default function MusicButton() {
  const [s, setS] = useState(music.state())
  useEffect(() => music.subscribe(setS), [])
  return (
    <button type="button" className="music-btn" onClick={() => music.toggle()} aria-label={s.playing ? '關掉音樂' : '播放音樂'}>
      {s.playing ? '🔊' : '🔇'}
    </button>
  )
}
