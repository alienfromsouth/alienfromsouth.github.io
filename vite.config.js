import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
export default defineConfig({
  plugins: [react()],
  // old versions are not part of the site; watching them can crash the dev server while files are copied in
  server: { watch: { ignored: ['**/archive/**'] } },
})