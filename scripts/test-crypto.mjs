// 自我檢查：加密 → 用正確密碼解密成功；用錯誤密碼得到不同 ID、且無法解密
import { deriveFromPassword, encryptJson, decryptJson } from '../src/lib/letterCrypto.js'
import assert from 'node:assert/strict'

const a = await deriveFromPassword('a7Kp2xQ9')
const a2 = await deriveFromPassword('a7Kp2xQ9')
const b = await deriveFromPassword('a7Kp2xQ8')
assert.equal(a.id, a2.id, '同一密碼要得到同一 ID')
assert.notEqual(a.id, b.id, '不同密碼要得到不同 ID')
assert.match(a.id, /^[0-9a-f]{64}$/)
const file = await encryptJson(a.key, { hello: '世界' })
assert.deepEqual(await decryptJson(a2.key, file), { hello: '世界' })
await assert.rejects(decryptJson(b.key, file))
console.log('✅ 加解密自我檢查通過')

// 通關密語：正規化後要能對上
import { deriveEggKey, normalizePassphrase } from '../src/lib/letterCrypto.js'
assert.equal(normalizePassphrase('  ＡＢＣ七號　月台 '), 'abc七號月台')
assert.equal(normalizePassphrase('Seven  Platform'), normalizePassphrase('sevenplatform'))
const egg = await encryptJson(await deriveEggKey('七號月台', a.id), { text: '彩蛋' })
assert.deepEqual(await decryptJson(await deriveEggKey(' 七號月台 ', a.id), egg), { text: '彩蛋' })
await assert.rejects(decryptJson(await deriveEggKey('八號月台', a.id), egg))
await assert.rejects(decryptJson(await deriveEggKey('七號月台', b.id), egg)) // 換一封信就對不上
console.log('✅ 通關密語自我檢查通過')
