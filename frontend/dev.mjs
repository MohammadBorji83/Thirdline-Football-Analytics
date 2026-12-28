import { createServer } from 'vite'

// Vite owns the backend lifecycle, including when started directly or in preview.
const server = await createServer({ server: { host: '127.0.0.1', port: 5183 } })
await server.listen()
server.printUrls()
