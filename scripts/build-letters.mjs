// 把明文的 friends.local.json 加密成 public/letters/<ID>.json
//
// 用法：
//   npm run build:letters                      → 讀 friends.local.json（正式資料）
//   npm run build:letters -- friends.example.json → 讀測試用假資料
//
// - 密碼欄位留空 ""，會自動產生 8 碼隨機密碼並寫回原檔。
// - 每次執行會先清空 public/letters/，避免改過密碼後舊檔案殘留。
import { readFileSync, writeFileSync, readdirSync, unlinkSync, mkdirSync, existsSync } from 'node:fs'
import { randomInt } from 'node:crypto'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { deriveFromPassword, deriveEggKey, encryptJson, normalizePassphrase, PASSWORD_PATTERN } from '../src/lib/letterCrypto.js'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const inputName = process.argv[2] || 'friends.local.json'
const inputPath = resolve(root, inputName)
const outDir = resolve(root, 'public/letters')

const CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789'
function randomPassword() {
  let s = ''
  for (let i = 0; i < 8; i++) s += CHARS[randomInt(CHARS.length)]
  return s
}

function fail(msg) {
  console.error('\n❌ ' + msg + '\n')
  process.exit(1)
}

if (!existsSync(inputPath)) fail(`找不到 ${inputName}。請確認檔案放在專案資料夾最上層。`)

let friends
try {
  friends = JSON.parse(readFileSync(inputPath, 'utf8'))
} catch (e) {
  fail(`${inputName} 格式有誤（通常是少了逗號或引號）：\n   ${e.message}`)
}
if (!Array.isArray(friends) || friends.length === 0) fail(`${inputName} 裡沒有任何朋友資料。`)

// 1. 檢查欄位、補上缺少的密碼
let generated = 0
const seen = new Set()
friends.forEach((f, i) => {
  const label = f.name ? `「${f.name}」` : `第 ${i + 1} 筆`
  if (!f.name) fail(`${label}沒有填 name（收信人名字）。`)
  if (!f.letter && !f.pages?.length) fail(`${label}沒有卡片圖，也沒有填 letter（信件內容）。`)
  if (!f.password) {
    f.password = randomPassword()
    generated++
  }
  if (!PASSWORD_PATTERN.test(f.password)) fail(`${label}的密碼「${f.password}」不是 8 碼英數。建議清空讓程式自動產生。`)
  if (f.passphrase && !normalizePassphrase(f.passphrase)) f.passphrase = ''
  if (f.passphrase && !f.eggContent) fail(`${label}有通關密語，但沒有填 eggContent（答對後出現的那句話）。`)
  if (seen.has(f.password)) fail(`${label}的密碼和別人重複了。`)
  seen.add(f.password)
})
if (generated > 0) {
  writeFileSync(inputPath, JSON.stringify(friends, null, 2) + '\n')
  console.log(`🔑 自動產生了 ${generated} 組新密碼，已寫回 ${inputName}`)
}

// 2. 清空舊的加密檔
mkdirSync(outDir, { recursive: true })
for (const file of readdirSync(outDir)) {
  if (file.endsWith('.json')) unlinkSync(resolve(outDir, file))
}

// 3. 逐一準備內容並加密
console.log(`\n正在加密 ${friends.length} 封信（每封約 1 秒）…\n`)
const rows = []
const ids = []
const jobs = []
for (const f of friends) {
  const { id, key } = await deriveFromPassword(f.password)
  // 放進加密檔的內容：不含 password 和通關密語；彩蛋內容再用通關密語加密一層（巢狀加密）
  const payload = {
    name: f.name,
    season: f.season === 'ny' ? 'ny' : 'xmas', // 決定開場和房間是聖誕還是跨年
    letter: f.letter || '',
    signature: f.signature || '',
    date: f.date || '',
    decorations: f.decorations || [],
  }
  // Canva 卡片圖（每頁一張）
  if (f.pages?.length) payload.pages = f.pages.map((p) => ({ dataUrl: p.dataUrl }))
  // 小禮物（透明背景圖，看完卡片後彈出）
  if (f.gift?.dataUrl) payload.gift = { dataUrl: f.gift.dataUrl }
  // 照片框與上傳的貼紙圖片：以 data URL 放進加密檔（只放有用到的圖片）
  if (f.photo) payload.photo = f.photo
  const used = new Set(payload.decorations.map((d) => d.src).filter((src) => src?.startsWith('upload:')).map((src) => src.slice(7)))
  const images = (f.uploadedImages || []).filter((im) => used.has(im.id))
  if (images.length) payload.uploadedImages = images
  if (f.passphrase) {
    payload.egg = await encryptJson(await deriveEggKey(f.passphrase, id), { text: f.eggContent })
    if (f.eggHint) payload.eggHint = f.eggHint // 提示直接顯示在密語畫面上，所以不另外加密
  }
  jobs.push({ f, id, key, payload })
}

// 檔案大小補齊：每封信都補到同樣大小（最大那封、無條件進位到 16 KB），
// 外人就看不出哪封信有照片、哪封寫得比較長
const PAD_STEP = 16 * 1024
const bytes = (obj) => Buffer.byteLength(JSON.stringify(obj))
const target = Math.ceil((Math.max(...jobs.map((j) => bytes(j.payload))) + 16) / PAD_STEP) * PAD_STEP
for (const { f, id, key, payload } of jobs) {
  payload.pad = ''
  payload.pad = ' '.repeat(target - bytes(payload))
  const fileText = JSON.stringify(await encryptJson(key, payload)) + '\n'
  writeFileSync(resolve(outDir, `${id}.json`), fileText)
  ids.push([id, f.name])
  rows.push({ 名字: f.name, 季: f.season === 'ny' ? '跨年' : '聖誕', 密碼: f.password, 彩蛋: f.passphrase ? '有' : '—', 檔案大小: `${Math.ceil(fileText.length / 1024)} KB`, 信件ID: id.slice(0, 12) + '…' })
}
console.table(rows)

// 4. 產生「信件 ID → 名字」對照表（只存在你電腦上，不進 GitHub），給 Google 試算表的「名單」分頁用
const listPath = resolve(root, '信件名單.local.tsv')
writeFileSync(listPath, ids.map(([id, name]) => `${id}\t${name}`).join('\n') + '\n')
console.log(`\n📋 已產生 信件名單.local.tsv（貼進試算表「名單」分頁用）`)

// 5. 「密碼對照表」：名字、密碼、通關密語、小禮物…，貼進你【自己的、不分享的】試算表。只存在你電腦上（*.local.tsv 不進 GitHub）。
// 不要貼進記錄打開次數的那份試算表（那份有網頁程式在讀）。
const header = ['名字', '季', '性質', '密碼', '通關密語', '提示', '彩蛋內容', '卡片頁數', '小禮物', '信件編號（前12碼）']
const sheetRows = jobs.map(({ f, id }) => [f.name, f.season === 'ny' ? '跨年' : '聖誕', f.circle === 'online' ? '網友' : '現實朋友', f.password, f.passphrase || '', f.eggHint || '', f.eggContent || '', f.pages?.length || (f.letter ? '文字信' : 0), f.gift?.dataUrl ? '有' : '', id.slice(0, 12)])
const clean = (v) => String(v).replace(/[\t\r\n]+/g, ' ')
writeFileSync(resolve(root, '密碼對照表.local.tsv'), [header, ...sheetRows].map((r) => r.map(clean).join('\t')).join('\n') + '\n')
console.log('🔑 已產生 密碼對照表.local.tsv（貼進你自己的試算表；不要分享、不要貼進記錄用的那份）')
// 6. 同步到 Google 試算表：名單（信件 ID＋名字）和密碼。要先在編輯器的「試算表同步設定」貼上管理金鑰（存在 admin.local.json，不上網）
//    沒設定、或網路連不上都不會讓加密失敗，只會提醒你。
try {
  const adminPath = resolve(root, 'admin.local.json')
  const url = process.env.LETTER_SYNC_URL || JSON.parse(readFileSync(resolve(root, 'src/tracking-config.json'), 'utf8')).endpoint
  if (!existsSync(adminPath) || !url) {
    console.log('\nℹ 還沒設定試算表同步（編輯器右上角「試算表同步設定」），這次沒有寫進試算表。')
  } else {
    const adminKey = JSON.parse(readFileSync(adminPath, 'utf8')).adminKey
    const payload = {
      event: 'sync',
      key: adminKey,
      friends: jobs.map(({ f, id }) => ({ id, name: f.name, password: f.password, passphrase: f.passphrase || '', circle: f.circle === 'online' ? 'online' : 'real', gift: !!f.gift?.dataUrl, pages: f.pages?.length || (f.letter ? '文字信' : 0) })),
    }
    const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(payload), redirect: 'follow', signal: AbortSignal.timeout(30000) })
    const text = (await res.text()).trim()
    if (text.startsWith('ok')) console.log(`\n☁ 已同步到 Google 試算表：名單和密碼共 ${text.split(':')[1] || jobs.length} 位`)
    else if (text === 'forbidden') console.log('\n⚠ 試算表拒絕了：管理金鑰不對。請重新執行 makeAdminKey，把新的金鑰貼到「試算表同步設定」。')
    else console.log(`\n⚠ 試算表沒有照預期回應（${res.status}）：${text.slice(0, 120)}\n  可能是 Apps Script 還沒更新、或還沒重新部署。`)
  }
} catch (e) {
  console.log(`\n⚠ 沒辦法連到試算表（${e.message}）。加密已經完成，只是這次名單和密碼沒有寫進試算表。`)
}

console.log(`\n✅ 完成！加密檔在 public/letters/（共 ${friends.length} 個）。`)
