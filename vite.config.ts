import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'
import fs from 'node:fs'
import { fileURLToPath } from 'node:url'

const contentFile = fileURLToPath(new URL('./src/data/interview-content.json', import.meta.url))

function interviewContentSave(): Plugin {
  return {
    name: 'interview-content-save',
    configureServer(server) {
      server.middlewares.use('/api/interview/save', (req, res) => {
        res.setHeader('Content-Type', 'application/json')
        if (req.method !== 'POST') {
          res.statusCode = 405
          res.end(JSON.stringify({ ok: false, error: '仅支持 POST' }))
          return
        }

        let raw = ''
        req.setEncoding('utf8')
        req.on('data', (chunk) => {
          raw += chunk
        })
        req.on('end', () => {
          try {
            const payload = JSON.parse(raw) as { title?: unknown; groups?: unknown }
            if (typeof payload.title !== 'string' || !Array.isArray(payload.groups)) {
              throw new Error('内容格式不正确，需要 { title, groups }')
            }
            const next = `${JSON.stringify({ title: payload.title, groups: payload.groups }, null, 2)}\n`
            const prev = fs.existsSync(contentFile) ? fs.readFileSync(contentFile, 'utf8') : ''
            if (prev !== next) {
              fs.writeFileSync(contentFile, next, 'utf8')
              const mod = server.moduleGraph.getModuleById(contentFile)
              if (mod) server.moduleGraph.invalidateModule(mod)
            }
            res.end(JSON.stringify({ ok: true, changed: prev !== next }))
          } catch (error) {
            res.statusCode = 400
            res.end(JSON.stringify({ ok: false, error: String(error) }))
          }
        })
      })
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), interviewContentSave()],
  server: {
    watch: {
      // 回写时不要让 Vite 触发整页刷新，打断正在编辑的用户
      ignored: ['**/src/data/interview-content.json'],
    },
  },
})
