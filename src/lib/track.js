// 領取追蹤：把「信件 ID + 事件」送到 Google Apps Script
// 只送隨機的信件 ID，不送名字或密碼。
import config from '../tracking-config.json'

export async function track(id, event) {
  if (!config.endpoint) return false // 還沒設定網址時直接略過
  try {
    // text/plain + no-cors：不觸發 CORS 預檢，Apps Script 照樣收得到內容
    await fetch(config.endpoint, {
      method: 'POST',
      mode: 'no-cors',
      keepalive: true,
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ id, event }),
    })
    return true
  } catch (err) {
    console.warn('追蹤紀錄送出失敗', err)
    return false
  }
}
