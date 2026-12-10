
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  resolve: {
    dedupe: ["react", "react-dom", "react-redux"],
  },
  plugins: [
    react(),
    tailwindcss(),
  ],
})
