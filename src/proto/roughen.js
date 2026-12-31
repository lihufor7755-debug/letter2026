// 把 SVG 形狀的邊緣「畫抖」，做出手繪感。
//
// 原本用 SVG 濾鏡（feDisplacementMap）做，但濾鏡在動畫的每一格都要重算，
// iPhone 記憶體不夠會直接打不開頁面。這裡改成：一開始沿著每個形狀的邊，每隔幾個單位取一個點，
// 加上一點平滑的位移，換成新的路徑。只算一次，之後動畫就跟一般圖形一樣輕。
const NS = 'http://www.w3.org/2000/svg'
const SHAPES = 'path,rect,circle,ellipse,line,polygon'
const GEOMETRY = ['x', 'y', 'width', 'height', 'rx', 'ry', 'cx', 'cy', 'r', 'x1', 'y1', 'x2', 'y2', 'points', 'd']

let measurer = null
function measurePath(d) {
  if (!measurer) {
    const svg = document.createElementNS(NS, 'svg')
    svg.setAttribute('width', '0')
    svg.setAttribute('height', '0')
    svg.style.position = 'absolute'
    measurer = document.createElementNS(NS, 'path')
    svg.appendChild(measurer)
    document.body.appendChild(svg)
  }
  measurer.setAttribute('d', d)
  return measurer
}

// 平滑的假雜訊：幾個不同頻率的正弦波疊起來，相鄰的點位移相近，線才會「抖」而不是「毛」
function wobble(x, y, s) {
  return Math.sin(x * 0.17 + s) * 0.55 + Math.sin(y * 0.13 + s * 1.7) * 0.45 + Math.sin((x - y) * 0.31 + s * 0.4) * 0.3
}

function shapeToD(el) {
  const n = (a) => Number(el.getAttribute(a) || 0)
  switch (el.tagName) {
    case 'path':
      return el.getAttribute('d')
    case 'rect': {
      const [x, y, w, h] = [n('x'), n('y'), n('width'), n('height')]
      return `M${x} ${y}H${x + w}V${y + h}H${x}Z`
    }
    case 'circle':
    case 'ellipse': {
      const [cx, cy] = [n('cx'), n('cy')]
      const rx = el.tagName === 'circle' ? n('r') : n('rx')
      const ry = el.tagName === 'circle' ? n('r') : n('ry')
      return `M${cx - rx} ${cy}A${rx} ${ry} 0 1 0 ${cx + rx} ${cy}A${rx} ${ry} 0 1 0 ${cx - rx} ${cy}Z`
    }
    case 'line':
      return `M${n('x1')} ${n('y1')}L${n('x2')} ${n('y2')}`
    case 'polygon':
      return `M${el.getAttribute('points')}Z`
    default:
      return null
  }
}

function roughD(d, amp, seed) {
  // 一條路徑可能有好幾段（好幾個 M），分開處理，不然會把段與段連起來
  return d
    .split(/(?=M)/)
    .filter((s) => s.trim())
    .map((sub, k) => {
      const closed = /z\s*$/i.test(sub.trim())
      const p = measurePath(sub)
      const len = p.getTotalLength()
      if (!len) return sub
      const a = amp * Math.min(1, len / 45) // 小東西（眼睛、星星）抖少一點，才不會變形
      const step = Math.max(2.5, len / 240)
      const count = Math.max(6, Math.ceil(len / step))
      const pts = []
      for (let i = 0; i <= count; i++) {
        if (closed && i === count) break
        const q = p.getPointAtLength((len * i) / count)
        pts.push(`${(q.x + wobble(q.x, q.y, seed + k) * a).toFixed(2)} ${(q.y + wobble(q.y, q.x, seed + k + 9) * a).toFixed(2)}`)
      }
      return 'M' + pts.join('L') + (closed ? 'Z' : '')
    })
    .join('')
}

/**
 * 把 root 底下所有形狀變成手繪感。
 * 加 data-smooth 的元素（和它的子元素）會跳過；加 data-rough="0.4" 可以讓那一塊抖得比較少（例如人臉）。
 */
export function roughen(root, { amp = 1.5 } = {}) {
  if (!root) return
  let seed = 1
  for (const el of root.querySelectorAll(SHAPES)) {
    if (el.closest('defs,clipPath,pattern,[data-smooth]')) continue
    const d = shapeToD(el)
    if (!d) continue
    const k = Number(el.closest('[data-rough]')?.dataset.rough ?? 1)
    const nd = roughD(d, amp * k, (seed += 1.37))
    if (el.tagName === 'path') {
      el.setAttribute('d', nd)
    } else {
      // 不能用 replaceWith：那個元素是 React 放的，換掉之後 React 收不回去會報錯。
      // 改成把原件藏起來，旁邊插一個畫抖過的 path。
      const path = document.createElementNS(NS, 'path')
      for (const { name, value } of el.attributes) if (!GEOMETRY.includes(name)) path.setAttribute(name, value)
      path.setAttribute('d', nd)
      el.parentNode.insertBefore(path, el)
      el.setAttribute('visibility', 'hidden')
    }
  }
}
