import { useRef, useState } from 'react'
import ReactCrop, { centerCrop, makeAspectCrop } from 'react-image-crop'
import { cropToDataUrl } from './imageUtils.js'

// 裁切對話框。aspect 有值就鎖定比例（照片框 4:3），沒值可自由裁切（貼紙）。
export default function ImageCropper({ src, aspect, maxSide, title, onDone, onCancel }) {
  const img = useRef(null)
  const [crop, setCrop] = useState()
  const [percent, setPercent] = useState()

  function onLoad(e) {
    const { width, height } = e.currentTarget
    const c = aspect
      ? centerCrop(makeAspectCrop({ unit: '%', width: 90 }, aspect, width, height), width, height)
      : { unit: '%', x: 5, y: 5, width: 90, height: 90 }
    setCrop(c)
    setPercent(c)
  }

  return (
    <div className="modal-backdrop">
      <div className="modal">
        <h2>{title}</h2>
        <p className="muted">拖曳框框選擇要保留的範圍</p>
        <div className="crop-area">
          <ReactCrop crop={crop} aspect={aspect} onChange={(c, pc) => { setCrop(c); setPercent(pc) }} keepSelection>
            <img ref={img} src={src} alt="" onLoad={onLoad} />
          </ReactCrop>
        </div>
        <div className="modal-actions">
          <button type="button" className="btn" onClick={onCancel}>取消</button>
          <button
            type="button"
            className="btn primary"
            disabled={!percent?.width || !percent?.height}
            onClick={() => onDone(cropToDataUrl(img.current, percent, maxSide))}
          >
            確定
          </button>
        </div>
      </div>
    </div>
  )
}
