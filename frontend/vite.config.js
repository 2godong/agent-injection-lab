import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  // 상위 폴더의 dataset/ 파일을 대시보드에서 읽기 위해 허용
  server: { fs: { allow: ['..'] } },
})
