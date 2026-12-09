// 卡片固定排版：上方收信人名字、中間內文、下方署名＋日期
// 暫時做法：內文只支援純文字＋換行；字體與裝飾在後續階段加上。
export default function Letter({ letter }) {
  return (
    <main className="letter-wrap">
      <article className="letter">
        <h1 className="letter-to">{letter.name}</h1>
        <div className="letter-body">{letter.letter}</div>
        <footer className="letter-sign">
          <div>{letter.signature}</div>
          <div className="letter-date">{letter.date}</div>
        </footer>
      </article>
    </main>
  )
}
