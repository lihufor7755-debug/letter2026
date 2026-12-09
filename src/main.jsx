import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.jsx'
import './style.css'

// 比較內文字體用：網址加 ?font=iansui 會換成芫荽
if (new URLSearchParams(location.search).get('font') === 'iansui') document.documentElement.dataset.font = 'iansui'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
