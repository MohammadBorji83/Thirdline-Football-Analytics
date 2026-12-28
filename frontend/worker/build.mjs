import { readFileSync, writeFileSync, mkdirSync, readdirSync, copyFileSync, rmSync } from 'node:fs'
import { extname } from 'node:path'
const types = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css',
  '.js': 'text/javascript',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
}
const assets = {}
for (const file of readdirSync('build-client', { recursive: true, withFileTypes: true })) {
  if (!file.isFile()) continue
  const mime = types[extname(file.name)]
  if (!mime) throw Error('Unsupported asset ' + file.name)
  const fileName = (file.parentPath + '/' + file.name).replaceAll('\\', '/')
  assets[fileName.slice('build-client'.length)] = [mime, readFileSync(fileName, 'base64')]
}
if (!assets['/index.html']) throw Error('Client not built')
const seed = JSON.parse(readFileSync('worker/agent.json', 'utf8'))
if (!seed.rows?.length) throw Error('Export the agent data first')
rmSync('dist', { recursive: true, force: true })
mkdirSync('dist/server', { recursive: true })
mkdirSync('dist/.openai', { recursive: true })
copyFileSync('.openai/hosting.json', 'dist/.openai/hosting.json')
const code = readFileSync('worker/index.js', 'utf8')
writeFileSync(
  'dist/server/index.js',
  'const assets=' + JSON.stringify(assets) + ';\nconst seed=' + JSON.stringify(seed) + ';\n' + code,
)
