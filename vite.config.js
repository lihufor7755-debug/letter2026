import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { readFile, writeFile, readdir, copyFile, rename } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import { resolve } from 'node:path'

const FRIENDS = resolve(import.meta.dirname, 'friends.local.json')
const BACKUP = resolve(import.meta.dirname, 'friends.backup.local.json')
const STICKERS = resolve(import.meta.dirname, 'public/stickers')

// 編輯器專用的本機 API（只在 npm run editor 時存在，不會出現在公開網站）
//   GET  /api/friends         讀 friends.local.json
//   PUT  /api/friends         存 friends.local.json（存之前先備份成 friends.backup.local.json）
//   GET  /api/stickers        列出 public/stickers/ 裡的圖片（新增檔案會自動出現）
function editorApi() {
  return {
    name: 'editor-api',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const send = (code, body) => {
          res.statusCode = code
          res.setHeader('Content-Type', 'application/json; charset=utf-8')
          res.end(JSON.stringify(body))
        }
        try {
          if (req.url === '/api/friends' && req.method === 'GET') {
            if (!existsSync(FRIENDS)) return send(200, { exists: false, friends: [] })
            return send(200, { exists: true, friends: JSON.parse(await readFile(FRIENDS, 'utf8')) })
          }
          if (req.url === '/api/friends' && req.method === 'PUT') {
            let body = ''
            for await (const chunk of req) body += chunk
            const friends = JSON.parse(body)
            if (!Array.isArray(friends)) return send(400, { error: '格式錯誤' })
            if (existsSync(FRIENDS)) await copyFile(FRIENDS, BACKUP)
            await writeFile(FRIENDS + '.tmp', JSON.stringify(friends, null, 2) + '\n')
            await rename(FRIENDS + '.tmp', FRIENDS)
            return send(200, { ok: true })
          }
          if (req.url === '/api/stickers') {
            const files = (await readdir(STICKERS)).filter((f) => /\.(png|svg|webp|gif|jpe?g)$/i.test(f)).sort()
            return send(200, files.map((f) => ({ src: `stickers/${f}`, name: f.replace(/\.[^.]+$/, '') })))
          }
        } catch (err) {
          return send(500, { error: String(err.message || err) })
        }
        next()
      })
    },
  }
}

// base: './' 讓網站放在 帳號.github.io/letter2026/ 底下也能正確載入
// 公開網站只建置 index.html；editor.html 只在本機 npm run editor 時使用
export default defineConfig({
  plugins: [react(), editorApi()],
  base: './',
})
