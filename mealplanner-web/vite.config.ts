import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defaultClientConditions, defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    // "source" makes workspace packages (@mealplanner/shared) resolve to their TypeScript source, so no rebuild is needed for the web app.
    conditions: ['source', ...defaultClientConditions],
  },
})
