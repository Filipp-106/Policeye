import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

/**
 * GitHub repository name - the ONLY place it is set.
 * GitHub Pages serves the app at https://<user>.github.io/<REPO_NAME>/,
 * so all asset paths need this prefix. If you rename or fork the repository,
 * change this value to the new repository name.
 */
const REPO_NAME = 'Policeye'

export default defineConfig(({ command, isPreview }) => ({
  // Local development runs at the root (http://localhost:5173/).
  // The production build and "npm run preview" use the GitHub Pages sub-path (/Policeye/).
  base: command === 'build' || isPreview ? `/${REPO_NAME}/` : '/',
  plugins: [react(), tailwindcss()],
  build: {
    rollupOptions: {
      output: {
        // Separate files for the big libraries, so the app code stays small.
        manualChunks: {
          react: ['react', 'react-dom', 'react-router-dom'],
          charts: ['recharts'],
        },
      },
    },
  },
}))
