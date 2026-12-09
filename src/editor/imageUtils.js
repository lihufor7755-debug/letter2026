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
