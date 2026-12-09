// 背景音樂：Cheerful Christmas Time（Tarush Singhal，CC0）
//
// iPhone 規定「使用者點過畫面才能出聲」，而且對串流播放很挑。所以：
//   1. 朋友按「打開」時（點擊當下）先用一小段靜音解鎖播放器，同時開始下載整首歌
//   2. 解開信之後，用下載好的檔案（blob）循環播放
// 靜音偏好記在這台裝置。
const TRACK = 'music/cheerful-christmas-time.mp3'
const SILENT = 'data:audio/mpeg;base64,SUQzBAAAAAAAI1RTU0UAAAAPAAADTGF2ZjYwLjE2LjEwMAAAAAAAAAAAAAAA//NwwAAAAAAAAAAAAEluZm8AAAAPAAAABgAAAykAWlpaWlpaWlpaWlpaWlpaWnt7e3t7e3t7e3t7e3t7e3t7nJycnJycnJycnJycnJycnL29vb29vb29vb29vb29vb293t7e3t7e3t7e3t7e3t7e3t7/////////////////////AAAAAExhdmM2MC4zMQAAAAAAAAAAAAAAACQCowAAAAAAAAMpso+sIAAAAAAAAAAAAAAAAAD/80DEAAAAA0gAAAAATEFNRTMuMTAwVVVVVVVVVVVVVUxBTUUzLjEwMFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVf/zQsRbAAADSAAAAABVVVVVVVVVVVVVVVVVVVVVVVVVVUxBTUUzLjEwMFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVf/zQMSkAAADSAAAAABVVVVVVVVVVVVVVVVVVVVVVVVVTEFNRTMuMTAwVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//NCxKMAAANIAAAAAFVVVVVVVVVVVVVVVVVVVVVVVVVVTEFNRTMuMTAwVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//NAxKQAAANIAAAAAFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVX/80LEowAAA0gAAAAAVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVU='
const MUTE_KEY = 'letter2026.muted'

const audio = typeof Audio !== 'undefined' ? new Audio() : null
let blobUrl = null
let loading = null
const listeners = new Set()

function emit() {
  for (const fn of listeners) fn(state())
}

export function state() {
  return { playing: !!audio && !audio.paused && audio.src === blobUrl, muted: isMuted() }
}

export function subscribe(fn) {
  listeners.add(fn)
  return () => listeners.delete(fn)
}

function isMuted() {
  try { return localStorage.getItem(MUTE_KEY) === '1' } catch { return false }
}

function setMuted(v) {
  try { localStorage.setItem(MUTE_KEY, v ? '1' : '0') } catch { /* 略過 */ }
}

function load() {
  loading ??= fetch(TRACK)
    .then((r) => r.arrayBuffer())
    .then((buf) => (blobUrl = URL.createObjectURL(new Blob([buf], { type: 'audio/mpeg' }))))
    .catch(() => { loading = null })
  return loading
}

/** 在使用者點擊的當下呼叫：解鎖播放器、開始下載 */
export function unlock() {
  if (!audio) return
  if (!audio.src || audio.src.startsWith('data:')) {
    audio.src = SILENT
    audio.play().catch(() => {})
  }
  load()
}

/** 開始播放（靜音偏好開著就不播） */
export async function start() {
  if (!audio || isMuted()) return emit()
  await load()
  if (!blobUrl) return emit()
  if (audio.src !== blobUrl) audio.src = blobUrl
  audio.loop = true
  audio.volume = 0.6
  try { await audio.play() } catch { /* 沒有點擊過（例如記住我自動解鎖）：等朋友按喇叭 */ }
  emit()
}

export function stop() {
  audio?.pause()
  emit()
}

/** 喇叭按鈕：在點擊當下呼叫 */
export async function toggle() {
  if (state().playing) {
    setMuted(true)
    stop()
  } else {
    setMuted(false)
    unlock()
    await start()
  }
}

audio?.addEventListener('play', emit)
audio?.addEventListener('pause', emit)
