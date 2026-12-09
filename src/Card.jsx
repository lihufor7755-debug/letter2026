// 卡片固定排版（朋友端與編輯器共用）
//   上方：收信人名字　→（可選）照片框　→ 中間：內文　→ 下方：署名＋日期
//   四周留白：裝飾貼紙
//
// 座標系統：卡片寬固定 400 單位，實際大小依螢幕縮放（1 單位 = 卡片寬 / 400）。
// 貼紙 { src, x, y, w, h, rotation, z, anchor }：x 為中心點；
//   anchor 'top' → y 是中心點距卡片頂端；'bottom' → y 是中心點距卡片底端（內文長度變了也貼在底部）。
import { forwardRef } from 'react'

export const CARD_UNITS = 400

export function resolveSrc(src, uploadedImages = []) {
  if (src?.startsWith('upload:')) return uploadedImages.find((im) => im.id === src.slice(7))?.dataUrl || ''
  return src
}

export function decorationStyle(d) {
  const u = (n) => `calc(${n} * var(--u))`
  return {
    left: u(d.x - d.w / 2),
    [d.anchor === 'bottom' ? 'bottom' : 'top']: u(d.y - d.h / 2),
    width: u(d.w),
    height: u(d.h),
    transform: `rotate(${d.rotation || 0}deg)`,
    zIndex: 1 + (d.z || 0),
  }
}

const Card = forwardRef(function Card({ letter, showDecorations = true, contentRef, children }, ref) {
  const decorations = [...(letter.decorations || [])].sort((a, b) => (a.z || 0) - (b.z || 0))
  return (
    <article className="card-paper">
      <div className="card-inner" ref={ref}>
        <div className="card-content" ref={contentRef}>
          <h1 className="card-to">{letter.name}</h1>
          {letter.photo && (
            <figure className="card-photo">
              <img src={letter.photo} alt="" />
            </figure>
          )}
          <div className="card-body">{letter.letter}</div>
          <footer className="card-sign">
            <div>{letter.signature}</div>
            <div className="card-date">{letter.date}</div>
          </footer>
        </div>
        {showDecorations &&
          decorations.map((d, i) => (
            <img key={i} className="card-deco" src={resolveSrc(d.src, letter.uploadedImages)} alt="" style={decorationStyle(d)} draggable="false" />
          ))}
        {children}
      </div>
    </article>
  )
})

export default Card
