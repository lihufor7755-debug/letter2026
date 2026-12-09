import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { readFile, writeFile, readdir, copyFile, rename } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { spawn } from 'node:child_process'

const FRIENDS = resolve(import.meta.dirname, 'friends.local.json')
const BACKUP = resolve(import.meta.dirname, 'friends.backup.local.json')
const ADMIN = resolve(import.meta.dirname, 'admin.local.json')
const STICKERS = resolve(import.meta.dirname, 'public/stickers')

// 編輯器專用的本機 API（只在 npm run editor 時存在，不會出現在公開網站）
//   GET  /api/friends         讀 friends.local.json
//   PUT  /api/friends         存 friends.local.json（存之前先備份成 friends.backup.local.json）
//   GET  /api/stickers        列出 public/stickers/ 裡的圖片（新增檔案會自動出現）
//   GET/PUT /api/admin        試算表同步的管理金鑰（存在 admin.local.json；只會回報有沒有設定，不會把金鑰傳回網頁）
//   POST /api/build           執行加密（等於 npm run build:letters），回傳輸出文字和安全檢查結果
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
          if (req.url === '/api/admin' && req.method === 'GET') {
            return send(200, { hasKey: existsSync(ADMIN) })
          }
          if (req.url === '/api/admin' && req.method === 'PUT') {
            let body = ''
            for await (const chunk of req) body += chunk
            const key = String(JSON.parse(body).adminKey || '').trim()
            if (!/^[0-9a-f]{32,128}$/i.test(key)) return send(400, { error: '金鑰格式不對（應該是一長串英文字母和數字）' })
            await writeFile(ADMIN, JSON.stringify({ adminKey: key }, null, 2) + '\n')
            return send(200, { ok: true })
          }
          if (req.url === '/api/build' && req.method === 'POST') {
            const out = await new Promise((done) => {
              const child = spawn(process.execPath, ['scripts/build-letters.mjs'], { cwd: import.meta.dirname })
              let text = ''
              child.stdout.on('data', (d) => (text += d))
              child.stderr.on('data', (d) => (text += d))
              child.on('close', (code) => done({ ok: code === 0, output: text }))
            })
            // 推上網之前的安全檢查：這些檔案一定要被 .gitignore 擋住，不能被推上去
            let ignore = ''
            try { ignore = await readFile(resolve(import.meta.dirname, '.gitignore'), 'utf8') } catch { /* 沒有就當作沒擋 */ }
            const must = ['friends.local.json', '*.local.json', '*.local.tsv']
            const missing = must.filter((m) => !ignore.split(/\r?\n/).includes(m))
            let letters = 0
            try { letters = (await readdir(resolve(import.meta.dirname, 'public/letters'))).filter((f) => f.endsWith('.json')).length } catch { /* 略過 */ }
            return send(200, { ...out, output: out.output.replace(/\u001b\[[0-9;]*m/g, ''), check: { missing, letters } })
          }
          if (req.url === '/api/stickers') {
            // 子資料夾＝分類；catalog.json 提供中文名稱；你自己丟進來的檔案用檔名當名稱
            const isImg = (f) => /\.(png|svg|webp|gif|jpe?g)$/i.test(f)
            let catalog = {}
            try { catalog = JSON.parse(await readFile(resolve(STICKERS, 'catalog.json'), 'utf8')) } catch { /* 沒有索引也沒關係 */ }
            const out = []
            for (const entry of await readdir(STICKERS, { withFileTypes: true })) {
              const files = entry.isDirectory()
                ? (await readdir(resolve(STICKERS, entry.name))).filter(isImg).map((f) => [`${entry.name}/${f}`, entry.name])
                : isImg(entry.name) ? [[entry.name, 'mine']] : []
              for (const [rel, cat] of files) {
                const src = `stickers/${rel}`
                const name = rel.split('/').pop().replace(/\.[^.]+$/, '')
                out.push({ src, cat, name: catalog[src]?.zh || name, en: catalog[src]?.en || '' })
              }
            }
            return send(200, out)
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
  build: {
    rollupOptions: {
      // 【暫時】proto-a / proto-b 是開場試做，選定後會移除
      input: { main: 'index.html', 'proto-a': 'proto-a.html', 'proto-b': 'proto-b.html' },
    },
  },
})
