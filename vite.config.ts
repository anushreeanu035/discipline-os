import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig, type Plugin } from 'vite'

/**
 * Stamps every build with an id and emits `version.json` next to the bundle.
 * The app compares that id with the one it started with and reloads itself when
 * a deploy is newer — otherwise a page left open, or a reload inside GitHub
 * Pages' ten-minute HTML cache, keeps serving the previous build.
 */
function buildStamp(): Plugin {
  const id = String(Date.now())
  return {
    name: 'discipline-build-stamp',
    apply: 'build',
    generateBundle() {
      this.emitFile({ type: 'asset', fileName: 'version.json', source: JSON.stringify({ build: id }) })
    },
  }
}

export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss(), buildStamp()],
  server: { host: '0.0.0.0', allowedHosts: true },
  preview: { host: '0.0.0.0', allowedHosts: true },
})
