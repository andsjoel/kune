import { fileURLToPath } from 'node:url'
import react from '@vitejs/plugin-react'
import tailwind from '@tailwindcss/vite'
import { defineConfig } from 'vitest/config'
import { loadEnv } from 'vite'
import { memberApi } from './server/member-api.js'

export default defineConfig(({ mode }) => ({
  plugins: [
    react(),
    tailwind(),
    memberApi({ ...loadEnv(mode, process.cwd(), 'KUNE_'), ...process.env }),
  ],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  test: { environment: 'jsdom', setupFiles: ['./src/test/setup.ts'] },
}))
