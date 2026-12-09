// 信件加解密核心（瀏覽器和建置腳本共用同一份）
//
// PBKDF2-SHA256(密碼, 全站 salt, 600,000 輪) → 512 bits
//   前 256 bits → 信件 ID（檔名，64 個十六進位字元）
//   後 256 bits → AES-GCM 金鑰
//
// 檔名一定要從慢速的 PBKDF2 導出，不能用 SHA-256 這類快速雜湊，
// 否則攻擊者可以對檔名快速暴力破解。
import config from './crypto-config.json' with { type: 'json' }

const subtle = globalThis.crypto.subtle
const enc = new TextEncoder()
const dec = new TextDecoder()

export function b64encode(bytes) {
  let s = ''
  for (let i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i])
  return btoa(s)
}

export function b64decode(str) {
  const s = atob(str)
  const out = new Uint8Array(s.length)
  for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i)
  return out
}

function toHex(bytes) {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')
}

/** 由密碼導出 { id, key } */
export async function deriveFromPassword(password) {
  const base = await subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits'])
  const bits = new Uint8Array(
    await subtle.deriveBits(
      { name: 'PBKDF2', hash: 'SHA-256', salt: b64decode(config.salt), iterations: config.iterations },
      base,
      512,
    ),
  )
  const id = toHex(bits.slice(0, 32))
  const key = await subtle.importKey('raw', bits.slice(32, 64), 'AES-GCM', false, ['encrypt', 'decrypt'])
  return { id, key }
}

/** 加密任意 JSON 物件 → { v, iv, ciphertext } */
export async function encryptJson(key, obj) {
  const iv = globalThis.crypto.getRandomValues(new Uint8Array(12))
  const ct = new Uint8Array(await subtle.encrypt({ name: 'AES-GCM', iv }, key, enc.encode(JSON.stringify(obj))))
  return { v: 1, iv: b64encode(iv), ciphertext: b64encode(ct) }
}

/** 解密 { v, iv, ciphertext } → JSON 物件；金鑰錯誤時丟出錯誤 */
export async function decryptJson(key, file) {
  const pt = await subtle.decrypt({ name: 'AES-GCM', iv: b64decode(file.iv) }, key, b64decode(file.ciphertext))
  return JSON.parse(dec.decode(pt))
}

/** 密碼格式：8 碼英數（大小寫＋數字） */
export const PASSWORD_PATTERN = /^[A-Za-z0-9]{8}$/

/**
 * 通關密語正規化：去掉所有空白（含中間）、全形轉半形（NFKC）、英文轉小寫
 * 例：「 ＡＢＣ　七號 月台 」→「abc七號月台」
 */
export function normalizePassphrase(s) {
  return String(s).normalize('NFKC').replace(/\s+/g, '').toLowerCase()
}

/** 由通關密語導出彩蛋金鑰（第二把鑰匙）。salt 加上信件 ID，每封信各自不同 */
export async function deriveEggKey(passphrase, letterId) {
  const base = await subtle.importKey('raw', enc.encode(normalizePassphrase(passphrase)), 'PBKDF2', false, ['deriveKey'])
  const salt = new Uint8Array([...b64decode(config.salt), ...enc.encode('egg:' + letterId)])
  return subtle.deriveKey(
    { name: 'PBKDF2', hash: 'SHA-256', salt, iterations: config.iterations },
    base,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  )
}
