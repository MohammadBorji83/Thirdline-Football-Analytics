import { spawn } from 'node:child_process'
import { createConnection } from 'node:net'
import { resolve } from 'node:path'
import { setTimeout as delay } from 'node:timers/promises'

const host = '127.0.0.1'

// Vite can outlive a separately launched Python server. Check before proxying
// each API request, including the first one after a terminal has been closed.
function listening(port) {
  return new Promise((resolve, reject) => {
    const socket = createConnection({ host, port })
    socket.once('connect', () => {
      socket.destroy()
      resolve(true)
    })
    socket.once('error', (err) => {
      if (err.code === 'ECONNREFUSED') resolve(false)
      else reject(err)
    })
    socket.setTimeout(1500, () => socket.destroy(new Error('Backend connection timed out')))
  })
}

export function localApi(python, port = 8035) {
  const proxy = { '/api': { target: 'http://' + host + ':' + port, changeOrigin: true } }
  function attach(server) {
    let child, pending
    const shutdown = () => child?.kill()
    process.once('exit', shutdown)
    server.httpServer?.once('close', () => {
      process.off('exit', shutdown)
      shutdown()
    })

    async function ensureBackend() {
      if (await listening(port)) return
      // Only start the HTTP server. The agent runs on manual POST requests.
      let failed
      if (!child) {
        const proc = spawn(python, ['-B', '-m', 'backend.main', '--port', String(port)], {
          cwd: resolve(server.config.root, '..'),
          stdio: 'inherit',
          windowsHide: true,
        })
        child = proc
        proc.once('error', (error) => { failed = error })
        proc.once('close', (code) => {
          if (child === proc) child = undefined
          failed ??= new Error('Backend exited with code ' + code)
        })
      }
      for (let i = 0; i < 80; i++) {
        await delay(100)
        if (await listening(port)) return
        if (failed) throw failed
      }
      throw new Error('Backend did not start within 8 seconds')
    }

    function ready() {
      pending ??= ensureBackend().finally(() => { pending = undefined })
      return pending
    }
    const report = (error) => server.config.logger.error('Thirdline API failed to start. Check THIRDLINE_PYTHON. ' + error)
    server.httpServer?.once('listening', () => ready().catch(report))

    server.middlewares.use(async (req, res, next) => {
      if (!req.url?.startsWith('/api/')) return next()
      try {
        await ready()
      } catch (error) {
        report(error)
        res.writeHead(503, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' })
        res.end(JSON.stringify({ error: 'Backend unavailable. Check the Python environment.' }))
        return
      }
      next()
    })
  }
  return {
    name: 'thirdline-local-api',
    apply: 'serve',
    config: () => ({ server: { proxy }, preview: { proxy } }),
    configureServer: attach,
    configurePreviewServer: attach,
  }
}
