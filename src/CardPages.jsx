// Canva 卡片：每一頁是一張圖，由上往下排。手機可以用兩指放大看細節。
export default function CardPages({ pages, name }) {
  return (
    <div className="card-pages">
      {pages.map((p, i) => (
        <img key={i} className="card-page" src={p.dataUrl} alt={pages.length > 1 ? `給${name}的卡片 第 ${i + 1} 頁` : `給${name}的卡片`} />
      ))}
    </div>
  )
}
