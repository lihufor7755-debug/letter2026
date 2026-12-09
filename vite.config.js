import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// base: './' 讓網站放在 帳號.github.io/letter2026/ 底下也能正確載入
export default defineConfig({
  plugins: [react()],
  base: './',
})
