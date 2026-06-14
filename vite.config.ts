import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { agentRunnerPlugin } from './vite-runner'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss(), agentRunnerPlugin()],
  server: {
    watch: {
      ignored: ['**/temp_run/**']
    }
  }
})
