import { build } from 'vite'
import sharp from 'sharp'
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { extname } from 'node:path'
import { execFileSync } from 'node:child_process'

// Generate everything in memory. Never read .env files or reuse a deployed build.
const { output } = await build({
  mode: 'portable',
  envDir: false,
  define: {
    'import.meta.env.VITE_SUPABASE_URL': '""',
    'import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY': '""',
    'import.meta.env.VITE_VAPID_PUBLIC_KEY': '""'
  },
  build: { write: false, modulePreload: false },
  logLevel: 'warn'
})
const assets = new Map(output.filter((a) => a.type === 'asset').map((a) => ['/' + a.fileName, a.source]))
const chunks = output.filter((a) => a.type === 'chunk')
if (chunks.length !== 1 || chunks[0].imports.length || chunks[0].dynamicImports.length)
  throw Error('Portable build needs one self-contained script.')
for (const file of ['mark.svg', 'icon-192.png']) assets.set('/' + file, readFileSync('public/' + file))
// A full PNG data URL exceeds Chromium's size limit for the --workshop CSS variable.
const background = await sharp('public/stag-workshop.png').webp({ quality: 94 }).toBuffer()
assets.set('/stag-workshop.webp', background)

function dataUrl(path) {
  if (path === '/stag-workshop.png') path = '/stag-workshop.webp'
  const mime = {
    '.svg': 'image/svg+xml',
    '.png': 'image/png',
    '.webp': 'image/webp',
    '.woff': 'font/woff',
    '.woff2': 'font/woff2'
  }
  const type = mime[extname(path)]
  if (!type || !assets.has(path)) throw Error('Unexpected asset ' + path)
  return 'data:' + type + ';base64,' + Buffer.from(assets.get(path)).toString('base64')
}
const licenses = readdirSync('licenses')
  .filter((file) => file.endsWith('.txt'))
  .map((file) => file + '\n' + readFileSync('licenses/' + file, 'utf8'))
  .join('\n\n')
  .replaceAll('&', '&amp;')
  .replaceAll('<', '&lt;')
const policy =
  "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; font-src data:; connect-src 'none'; base-uri 'none'; form-action 'none'"
const html = String(assets.get('/index.html'))
  .replace('Shared dashboard · Hong Kong', 'Local profiles · Hong Kong')
  .replace(
    /<title>.*?<\/title>/,
    '<title>The Output Project — Offline</title>\n  <meta http-equiv="Content-Security-Policy" content="' +
      policy +
      '">'
  )
  .replace(/\s*<link rel="(?:manifest|apple-touch-icon|preload)"[^>]*>/g, '')
  .replace(
    /<script [^>]*src="[^"]+"[^>]*><\/script>/,
    () => '<script type="module">' + chunks[0].code.replace(/<\/script/gi, '<\\/script') + '</script>'
  )
  .replace(/<link rel="stylesheet"[^>]*href="([^"]+)"[^>]*>/g, (_, path) => {
    const css = assets
      .get(path)
      .toString()
      .replace(/url\(["']?(\/[^"')]+)["']?\)/g, (_, url) => 'url(' + dataUrl(url) + ')')
    return '<style>' + css + '</style>'
  })
  .replaceAll('/mark.svg', dataUrl('/mark.svg'))
  .replaceAll('/icon-192.png', dataUrl('/icon-192.png'))
  .replace('</body>', () => '<template id="third-party-notices">' + licenses + '</template>\n</body>')
if (
  !html.includes('<script type="module">') ||
  !html.includes('<style>') ||
  /(?:src|href)="\/|\.supabase\.co|\/assets\//.test(html)
)
  throw Error('Check for external references or missing inline assets.')

mkdirSync('portable', { recursive: true })
const file = 'portable/The-Output-Project.html'
writeFileSync(file, html)
console.log(file, Buffer.byteLength(html), 'bytes')
if (process.platform === 'win32') {
  // The HTML also works alone. Package just these files, never local backups.
  writeFileSync('portable/使用说明.txt', '\uFEFF' + readFileSync('scripts/portable-help.txt', 'utf8'))
  execFileSync('powershell.exe', [
    '-NoProfile',
    '-NonInteractive',
    '-Command',
    `
    $ErrorActionPreference = 'Stop'
    Add-Type -AssemblyName System.IO.Compression, System.IO.Compression.FileSystem
    $stream = [IO.File]::Create('portable/The-Output-Project-Portable.zip')
    try {
      $zip = [IO.Compression.ZipArchive]::new($stream, 'Create', $false, [Text.Encoding]::UTF8)
      foreach ($file in 'The-Output-Project.html', '使用说明.txt') {
        [IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zip, "portable/$file", $file) | Out-Null
      }
      foreach ($file in Get-ChildItem -File licenses/*.txt) {
        [IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zip, $file.FullName, "licenses/$($file.Name)") | Out-Null
      }
    } finally {
      if ($zip) { $zip.Dispose() }
      $stream.Dispose()
    }
  `
  ])
  console.log('portable/The-Output-Project-Portable.zip')
}
