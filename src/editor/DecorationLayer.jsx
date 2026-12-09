import { useEffect, useRef, useState } from 'react'
import { Stage, Layer, Image as KImage, Transformer, Rect } from 'react-konva'
import { CARD_UNITS, resolveSrc } from '../Card.jsx'

// 疊在卡片上的 Konva 圖層：拖曳、縮放、旋轉貼紙。
// 座標一律用「卡片單位」（寬 400），Layer 再整體縮放成實際像素。
// 貼紙不能蓋到內容區（名字、照片、內文、署名），可以一半超出卡片邊緣。

function useImages(srcs) {
  const [imgs, setImgs] = useState({})
  useEffect(() => {
    for (const src of srcs) {
      if (!src || imgs[src]) continue
      const im = new window.Image()
      im.onload = () => setImgs((m) => ({ ...m, [src]: im }))
      im.src = src
    }
  }, [srcs.join('|')]) // eslint-disable-line react-hooks/exhaustive-deps
  return imgs
}

/** 把貼紙中心推出內容區，並限制在卡片範圍內（可超出一半） */
export function constrain(cx, cy, hw, hh, content, W, H) {
  cx = Math.min(Math.max(cx, 0), W)
  cy = Math.min(Math.max(cy, 0), H)
  const L = content.x - hw, R = content.x + content.w + hw
  const T = content.y - hh, B = content.y + content.h + hh
  if (cx > L && cx < R && cy > T && cy < B) {
    const moves = [
      [cx - L, L, cy], [R - cx, R, cy],
      [cy - T, cx, T], [B - cy, cx, B],
    ].filter(([, x, y]) => x >= 0 && x <= W && y >= 0 && y <= H)
    moves.sort((a, b) => a[0] - b[0])
    if (moves.length) [, cx, cy] = moves[0]
  }
  return [cx, cy]
}

export default function DecorationLayer({ decorations, uploadedImages, widthPx, H, content, selected, onSelect, onChange }) {
  const scale = widthPx / CARD_UNITS
  const srcs = decorations.map((d) => resolveSrc(d.src, uploadedImages))
  const imgs = useImages(srcs)
  const tr = useRef(null)
  const nodes = useRef([])
  const [dragging, setDragging] = useState(false)

  useEffect(() => {
    const node = selected != null ? nodes.current[selected] : null
    tr.current?.nodes(node ? [node] : [])
    tr.current?.getLayer()?.batchDraw()
  }, [selected, decorations])

  const cyOf = (d) => (d.anchor === 'bottom' ? H - d.y : d.y)

  function commit(i, patch) {
    const d = { ...decorations[i], ...patch }
    const cy = patch.cy ?? cyOf(decorations[i])
    delete d.cy
    d.anchor = cy > H / 2 ? 'bottom' : 'top'
    d.y = Math.round((d.anchor === 'bottom' ? H - cy : cy) * 10) / 10
    d.x = Math.round(d.x * 10) / 10
    onChange(decorations.map((old, j) => (j === i ? d : old)))
  }

  const order = decorations.map((d, i) => i).sort((a, b) => (decorations[a].z || 0) - (decorations[b].z || 0))

  return (
    <Stage
      className="deco-stage"
      width={widthPx}
      height={H * scale}
      onMouseDown={(e) => e.target === e.target.getStage() && onSelect(null)}
      onTouchStart={(e) => e.target === e.target.getStage() && onSelect(null)}
    >
      <Layer scaleX={scale} scaleY={scale}>
        {(dragging || selected != null) && (
          <Rect x={content.x} y={content.y} width={content.w} height={content.h}
            stroke="#b5483b" strokeWidth={1.5 / scale} dash={[6 / scale, 4 / scale]} fill="rgba(181,72,59,0.05)" listening={false} />
        )}
        {order.map((i) => {
          const d = decorations[i]
          return (
            <KImage
              key={i}
              ref={(n) => (nodes.current[i] = n)}
              image={imgs[srcs[i]]}
              x={d.x}
              y={cyOf(d)}
              width={d.w}
              height={d.h}
              offsetX={d.w / 2}
              offsetY={d.h / 2}
              rotation={d.rotation || 0}
              draggable
              onMouseDown={() => onSelect(i)}
              onTouchStart={() => onSelect(i)}
              onDragStart={() => { onSelect(i); setDragging(true) }}
              dragBoundFunc={(pos) => {
                const [cx, cy] = constrain(pos.x / scale, pos.y / scale, d.w / 2, d.h / 2, content, CARD_UNITS, H)
                return { x: cx * scale, y: cy * scale }
              }}
              onDragEnd={(e) => { setDragging(false); commit(i, { x: e.target.x(), cy: e.target.y() }) }}
              onTransformEnd={(e) => {
                const n = e.target
                const w = Math.max(12, d.w * n.scaleX())
                const h = Math.max(12, d.h * n.scaleY())
                n.scaleX(1); n.scaleY(1)
                const [cx, cy] = constrain(n.x(), n.y(), w / 2, h / 2, content, CARD_UNITS, H)
                commit(i, { x: cx, cy, w: Math.round(w), h: Math.round(h), rotation: Math.round(n.rotation()) })
              }}
            />
          )
        })}
        <Transformer
          ref={tr}
          keepRatio
          rotationSnaps={[0, 90, 180, 270]}
          enabledAnchors={['top-left', 'top-right', 'bottom-left', 'bottom-right']}
          anchorSize={14}
          boundBoxFunc={(oldBox, box) => (box.width < 12 * scale || box.height < 12 * scale ? oldBox : box)}
        />
      </Layer>
    </Stage>
  )
}
