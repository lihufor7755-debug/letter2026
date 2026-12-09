import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import Editor from './Editor.jsx'
import 'react-image-crop/dist/ReactCrop.css'
import '../style.css'
import './editor.css'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <Editor />
  </StrictMode>,
)
