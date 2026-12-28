import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { localApi } from './local-api.mjs'

export default defineConfig(({ mode }) => {
  const { THIRDLINE_PYTHON } = loadEnv(mode, import.meta.dirname, 'THIRDLINE_')
  return {
    build: { outDir: 'build-client' },
    base: './',
    plugins: [react(), tailwindcss(), localApi(THIRDLINE_PYTHON || 'python')],
  }
})
