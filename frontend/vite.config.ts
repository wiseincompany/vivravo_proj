import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'
import { fileURLToPath } from 'url'
import fs from 'fs'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

/** 프로젝트 루트 .env_local에서 VITE_ 변수 로드 (로컬: ../.env_local, Docker: /.env_local) */
function loadEnvLocal(): Record<string, string> {
  const paths = [
    path.resolve(__dirname, '../.env_local'),
    '/.env_local', // Docker 마운트 경로
  ]
  let content = ''
  for (const p of paths) {
    if (fs.existsSync(p)) {
      content = fs.readFileSync(p, 'utf-8')
      break
    }
  }
  const env: Record<string, string> = {}
  for (const line of content.split(/\r?\n/)) {
    const trimmed = line.trim()
    if (!trimmed || trimmed.startsWith('#')) continue
    const eqIndex = trimmed.indexOf('=')
    if (eqIndex <= 0) continue
    const key = trimmed.slice(0, eqIndex).trim()
    const value = trimmed.slice(eqIndex + 1).trim().replace(/^["']|["']$/g, '').replace(/\r/g, '')
    if (key.startsWith('VITE_')) {
      env[key] = value
    } else if (key === 'PORTONE_MERCHANT_ID') {
      env.VITE_PORTONE_MERCHANT_ID = value
    } else if (key === 'PORTONE_PG') {
      env.VITE_PORTONE_PG = value
    } else if (key === 'PORTONE_PG_STORE_ID' || key === 'VITE_PORTONE_PG_STORE_ID') {
      env.VITE_PORTONE_PG_STORE_ID = value
    } else if (key === 'PORTONE_CHANNEL_KEY' || key === 'VITE_PORTONE_CHANNEL_KEY') {
      env.VITE_PORTONE_CHANNEL_KEY = value
    }
  }
  return env
}

const envLocal = loadEnvLocal()

/** API 베이스 URL: 브라우저는 상대경로만 사용해야 Vite 프록시가 동작함 */
function resolveApiBaseUrl(): string {
  const v = process.env.VITE_API_BASE_URL || envLocal.VITE_API_BASE_URL || ''
  // http(s):// 절대 URL이면 무시 (브라우저에서 backend:8000 등 해석 불가)
  if (v && (v.startsWith('http://') || v.startsWith('https://'))) {
    return '/api/v1'
  }
  return v || '/api/v1'
}

// https://vitejs.dev/config/
export default defineConfig({
  envDir: path.resolve(__dirname, '..'),
  define: {
    'import.meta.env.VITE_API_BASE_URL': JSON.stringify(resolveApiBaseUrl()),
    // process.env 우선 (Docker env_file), 없으면 loadEnvLocal
    'import.meta.env.VITE_PORTONE_MERCHANT_ID': JSON.stringify(
      process.env.VITE_PORTONE_MERCHANT_ID || envLocal.VITE_PORTONE_MERCHANT_ID || ''
    ),
    'import.meta.env.VITE_PORTONE_PG': JSON.stringify(
      process.env.VITE_PORTONE_PG || envLocal.VITE_PORTONE_PG || 'html5_inicis'
    ),
    'import.meta.env.VITE_PORTONE_PG_STORE_ID': JSON.stringify(
      process.env.VITE_PORTONE_PG_STORE_ID || envLocal.VITE_PORTONE_PG_STORE_ID || ''
    ),
    'import.meta.env.VITE_PORTONE_CHANNEL_KEY': JSON.stringify(
      process.env.VITE_PORTONE_CHANNEL_KEY || envLocal.VITE_PORTONE_CHANNEL_KEY || ''
    ),
  },
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  server: {
    host: '0.0.0.0',
    port: process.env.VITE_PORT ? parseInt(process.env.VITE_PORT) : 3000,
    watch: {
      usePolling: true,
    },
    proxy: {
      '/api': {
        // Docker: VITE_PROXY_TARGET, 로컬: BACKEND_URL 또는 localhost:8000
        target: process.env.VITE_PROXY_TARGET || process.env.BACKEND_URL || 'http://localhost:8000',
        changeOrigin: true,
        secure: false,
        ws: true, // WebSocket 지원
      },
      '/uploads': {
        target: process.env.VITE_PROXY_TARGET || process.env.BACKEND_URL || 'http://localhost:8000',
        changeOrigin: true,
        secure: false,
      },
    },
  },
})
