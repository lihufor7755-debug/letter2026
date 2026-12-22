// 回禮區（公開塗鴉／卡片）與悄悄話（只給你）的資料層。
//   · 正式：存在 Google Apps Script（apps-script/Code.gs 的 wall、whisper），tracking-config.json 的 "wall" 設成 true
//   · 示範（預設）：只存在這支手機的 localStorage，並放幾筆假資料，用來測畫面
// 【注意】回禮區的內容是公開的、不加密；只有名單裡的信件 ID 才寫得進去。
import config from '../tracking-config.json'

const DEMO_KEY = 'letter2026.wall.demo'
const CODE_KEY = 'letter2026.wallCode'
export const wallIsLive = !!config.wall && !!config.endpoint

const svg = (body, bg = '#f4ecdc') =>
  'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 300"><rect width="300" height="300" fill="${bg}"/>${body}</svg>`)

const SEED = [
  { uid: 's1', nick: '小雪', text: '今年也謝謝你！', time: 1, type: 'box', style: 0, items: [{ kind: 'doodle', url: svg('<path d="M150 50 L175 130 L260 135 L192 185 L215 265 L150 218 L85 265 L108 185 L40 135 L125 130Z" fill="#e3aa3e" stroke="#2b2230" stroke-width="6" stroke-linejoin="round"/>') }] },
  { uid: 's2', nick: '阿豪', text: '', time: 2, type: 'ornament', style: 4, items: [{ kind: 'doodle', url: svg('<path d="M150 40 L95 130 H125 L75 210 H225 L175 130 H205Z" fill="#55683c" stroke="#2b2230" stroke-width="6" stroke-linejoin="round"/><rect x="138" y="210" width="24" height="40" fill="#6a3826"/><circle cx="130" cy="150" r="9" fill="#b8393a"/><circle cx="172" cy="185" r="9" fill="#e3aa3e"/>', '#cfe0ff') }] },
  { uid: 's3', nick: '米米', text: '畫了一張卡片給你', time: 3, type: 'frame', style: 2, items: [{ kind: 'card', url: svg('<rect x="24" y="24" width="252" height="252" fill="none" stroke="#b8393a" stroke-width="8" stroke-dasharray="14 8"/><text x="150" y="165" font-size="48" text-anchor="middle" fill="#2b2230" font-family="serif">Merry</text>', '#fff6e6') }] },
  { uid: 's4', nick: '阿哲', text: '', time: 4, type: 'sock', style: 1, items: [{ kind: 'doodle', url: svg('<circle cx="150" cy="150" r="90" fill="#3f8a86"/>') }] },
]

const readDemo = () => {
  try { return JSON.parse(localStorage.getItem(DEMO_KEY) || '[]') } catch { return [] }
}

/** 這台裝置記住的解鎖碼（網友的回禮要用）。碼本身只存在 Apps Script，網頁不知道正確答案 */
export const savedCode = () => {
  try { return localStorage.getItem(CODE_KEY) || '' } catch { return '' }
}
export function rememberCode(code) {
  try { localStorage.setItem(CODE_KEY, code) } catch { /* 略過 */ }
}
export function forgetCode() {
  try { localStorage.removeItem(CODE_KEY) } catch { /* 略過 */ }
}

/**
 * 回禮區所有人的回禮，新的在前。
 * 網友的回禮如果沒帶對解鎖碼，伺服器只會回傳馬賽克縮圖，原圖網址根本不送出來。
 */
export async function listGifts(code = savedCode()) {
  if (!wallIsLive) return [...readDemo(), ...SEED].sort((a, b) => b.time - a.time)
  try {
    const res = await fetch(`${config.endpoint}?action=wall&code=${encodeURIComponent(code)}`, { cache: 'no-store' })
    const data = await res.json()
    return Array.isArray(data) ? data : []
  } catch {
    return []
  }
}

async function postJson(body) {
  // text/plain + no-cors：不觸發 CORS 預檢，Apps Script 照樣收得到（看不到回應內容）
  await fetch(config.endpoint, {
    method: 'POST',
    mode: 'no-cors',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify(body),
  })
}

/**
 * 送出回禮
 *   items = [{ kind: 'doodle' | 'card', dataUrl }]
 *   nick  = 朋友自己填的暱稱
 *   look  = { type: 'box' | 'ornament' | 'sock' | 'frame', style, x, y } 這份回禮長什麼樣、擺在哪
 */
export async function postGift({ id, nick, text, items, look }) {
  // uid 在這裡產生：送出用 no-cors 收不到回應，先記起來，之後才知道哪一份是自己放的
  const uid = crypto.randomUUID ? crypto.randomUUID() : `u-${Date.now()}-${Math.random().toString(36).slice(2)}`
  rememberMine(uid)
  if (!wallIsLive) {
    const mine = readDemo()
    mine.push({ uid, nick, text, time: Date.now(), ...look, items: items.map((i) => ({ kind: i.kind, url: i.dataUrl })) })
    localStorage.setItem(DEMO_KEY, JSON.stringify(mine))
    return
  }
  await postJson({ id, event: 'wall', nick, text, items, look: { ...look, uid } })
}

const MINE_KEY = 'letter2026.myGifts'

/** 這台裝置放過哪幾份回禮（只用來判斷能不能拖） */
export function myGiftUids() {
  try { return JSON.parse(localStorage.getItem(MINE_KEY) || '[]') } catch { return [] }
}
function rememberMine(uid) {
  try { localStorage.setItem(MINE_KEY, JSON.stringify([...myGiftUids(), uid].slice(-50))) } catch { /* 略過 */ }
}

/** 搬動回禮的位置。朋友只能搬自己的（帶 id），你在「我的房間」用管理金鑰可以搬全部 */
export async function moveGifts({ id, key, moves }) {
  if (!moves.length) return
  if (!wallIsLive) {
    const mine = readDemo()
    for (const m of moves) {
      const hit = mine.find((g) => g.uid === m.uid)
      if (hit) Object.assign(hit, { x: m.x, y: m.y })
    }
    localStorage.setItem(DEMO_KEY, JSON.stringify(mine))
    return
  }
  await postJson({ event: 'move', id, key, moves })
}

/** 悄悄話：只有你（試算表的擁有者）看得到。name 是朋友自己填的，可留空 */
export async function sendWhisper({ id, text, name }) {
  if (!wallIsLive) return
  await postJson({ id, event: 'whisper', text, name })
}
