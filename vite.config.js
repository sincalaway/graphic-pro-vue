import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

export default defineConfig({
  plugins: [vue()],
  build: {
    // 素材库（纯 SVG 数据，约 1.1MB）已异步拆分为独立 chunk，不阻塞首屏
    chunkSizeWarningLimit: 1300,
  },
})
