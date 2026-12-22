// 圖片處理：裁切 → 縮到最長邊 maxSide → 轉 WebP（品質 0.8）→ data URL
// 圖片以 data URL 存進 friends.local.json，加密後放進信件檔，不會另外變成公開圖檔。
export function readFileAsDataUrl(file) {
  return new Promise((ok, fail) => {
    const r = new FileReader()
    r.onload = () => ok(r.result)
    r.onerror = fail
    r.readAsDataURL(file)
  })
}

/** percentCrop：react-image-crop 的百分比裁切框 */
export function cropToDataUrl(img, percentCrop, maxSide) {
  const sx = (percentCrop.x / 100) * img.naturalWidth
  const sy = (percentCrop.y / 100) * img.naturalHeight
  const sw = (percentCrop.width / 100) * img.naturalWidth
  const sh = (percentCrop.height / 100) * img.naturalHeight
  const scale = Math.min(1, maxSide / Math.max(sw, sh))
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(sw * scale))
  canvas.height = Math.max(1, Math.round(sh * scale))
  canvas.getContext('2d').drawImage(img, sx, sy, sw, sh, 0, 0, canvas.width, canvas.height)
  const webp = canvas.toDataURL('image/webp', 0.8)
  // 不支援 WebP 的瀏覽器會回傳 PNG（很大），改用 JPEG
  return webp.startsWith('data:image/webp') ? webp : canvas.toDataURL('image/jpeg', 0.85)
}

/**
 * Canva 匯出的卡片圖：不裁切，只縮到最長邊 maxSide、轉 WebP（品質 0.88，文字才清楚）。
 * GIF 保留原檔（才會動）。
 */
export async function cardFileToDataUrl(file, maxSide = 2000) {
  const raw = await readFileAsDataUrl(file)
  if (file.type === 'image/gif') return raw
  const img = await new Promise((ok, fail) => {
    const im = new Image()
    im.onload = () => ok(im)
    im.onerror = fail
    im.src = raw
  })
  const scale = Math.min(1, maxSide / Math.max(img.naturalWidth, img.naturalHeight))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(img.naturalWidth * scale)
  canvas.height = Math.round(img.naturalHeight * scale)
  canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height)
  const webp = canvas.toDataURL('image/webp', 0.88)
  return webp.startsWith('data:image/webp') ? webp : canvas.toDataURL('image/jpeg', 0.9)
}

/**
 * 小禮物：縮到最長邊 maxSide。PNG／WebP 的透明背景會保留（WebP 有 alpha）；JPG 沒有透明，會是方形的。
 */
export async function giftFileToDataUrl(file, maxSide = 700) {
  const raw = await readFileAsDataUrl(file)
  const img = await new Promise((ok, fail) => {
    const im = new Image()
    im.onload = () => ok(im)
    im.onerror = fail
    im.src = raw
  })
  const scale = Math.min(1, maxSide / Math.max(img.naturalWidth, img.naturalHeight))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(img.naturalWidth * scale)
  canvas.height = Math.round(img.naturalHeight * scale)
  canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height)
  const webp = canvas.toDataURL('image/webp', 0.9)
  return webp.startsWith('data:image/webp') ? webp : canvas.toDataURL('image/png')
}

/**
 * 馬賽克縮圖：把圖縮成 16×16 存成 data URL（約幾百位元組）。
 * 用途：上鎖的回禮只會把這張小圖傳給對方，原圖留在伺服器那邊不送出。
 * 16×16 還原不回原圖，所以就算對方存檔或截圖，也只拿得到馬賽克。
 */
export async function makeMosaic(dataUrl, size = 16) {
  const img = await new Promise((ok, fail) => {
    const im = new Image()
    im.onload = () => ok(im)
    im.onerror = fail
    im.src = dataUrl
  })
  const c = document.createElement('canvas')
  const ratio = img.naturalHeight / img.naturalWidth || 1
  c.width = size
  c.height = Math.max(1, Math.round(size * ratio))
  const g = c.getContext('2d')
  g.fillStyle = '#fff'
  g.fillRect(0, 0, c.width, c.height)
  g.drawImage(img, 0, 0, c.width, c.height)
  const webp = c.toDataURL('image/webp', 0.8)
  return webp.startsWith('data:image/webp') ? webp : c.toDataURL('image/png')
}
