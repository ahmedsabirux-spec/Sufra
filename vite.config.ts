import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { viteSingleFile } from 'vite-plugin-singlefile'

// `npm run build` → normal static build in dist/ (deploy this on Replit)
// `npm run build:single` → one self-contained HTML file in dist-single/ (for quick sharing/previews)
export default defineConfig(({ mode }) => ({
  base: './',
  plugins: [react(), tailwindcss(), ...(mode === 'single' ? [viteSingleFile()] : [])],
  build: mode === 'single' ? { outDir: 'dist-single' } : { outDir: 'dist' },
  server: { allowedHosts: true },
  preview: { allowedHosts: true },
}))
