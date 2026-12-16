// Serve the compiled app on loopback only. The same URL preserves browser storage.
import { createServer } from 'node:http'
import { readFileSync, readdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { extname, join, sep } from 'node:path'
import { spawn } from 'node:child_process'

const base = fileURLToPath(new URL('./dist/', import.meta.url))
function available(path) {
  return readdirSync(base, { recursive: true }).some((p) => p.split(sep).join('/') === path)
}
const port = 5173,
  host = '127.0.0.1',
  url = 'http://' + host + ':' + port + '/'
const mime = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css',
  '.woff2': 'font/woff2',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.json': 'application/json'
}
const server = createServer((req, res) => {
  const path = req.url.split('?')[0].slice(1) || 'index.html'
  const type = mime[extname(path)]
  if (
    req.headers.host !== host + ':' + port ||
    !['GET', 'HEAD'].includes(req.method) ||
    !available(path) ||
    !type
  ) {
    res.writeHead(404).end()
    return
  }
  try {
    const contents = readFileSync(join(base, path))
    res.writeHead(200, {
      'Content-Type': type,
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': 'no-cache',
      'X-Frame-Options': 'DENY',
      'X-Output-App': 'local'
    })
    res.end(contents)
  } catch {
    res.writeHead(404).end()
  }
})
function launch() {
  console.log('The Output Project    ' + url)
  if (process.argv.includes('--open') && process.platform === 'win32') {
    spawn('rundll32.exe', ['url.dll,FileProtocolHandler', url], { detached: true, stdio: 'ignore' }).unref()
  }
}
server.once('error', async (error) => {
  if (error.code === 'EADDRINUSE') {
    const response = await fetch(url, { method: 'HEAD', redirect: 'error' }).catch(() => null)
    if (response?.headers.get('X-Output-App') === 'local') {
      launch()
      return
    }
  }
  console.error('Could not start local app.', error.message)
  process.exitCode = 1
})
server.listen(port, host, () => {
  launch()
  console.log('Keep this window open while using the app. Press Ctrl+C to stop.')
})
