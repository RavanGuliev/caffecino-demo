import { cpSync } from 'node:fs'
import { resolve } from 'node:path'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// Vision board-un server hissəsi (vision/, PHP): build zamanı dist/vision-app-a kopyalanır.
// Baza, yüklənmiş şəkillər və açar faylı bilərəkdən kopyalanmır ki, serverdəkilərin üstünə yazılmasın.
const VISION_FILES = [
  'api.php', 'config.php',
  'data/.htaccess', 'uploads/.htaccess',
]

function visionBoard() {
  let config
  return {
    name: 'vision-board',
    apply: 'build',
    configResolved(c) { config = c },
    closeBundle() {
      for (const f of VISION_FILES) {
        cpSync(resolve(config.root, 'vision', f), resolve(config.root, config.build.outDir, 'vision-app', f))
      }
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss(), visionBoard()],
  server: {
    port: 5555,
    // Lokalda PHP hissəsi: npm run vision
    proxy: {
      '/vision-app/': {
        target: 'http://127.0.0.1:8001',
        rewrite: (path) => path.replace(/^\/vision-app/, ''),
      },
    },
  }
})
