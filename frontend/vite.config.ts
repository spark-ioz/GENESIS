import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
export default defineConfig({base:'./',build:{assetsDir:'static',rollupOptions:{output:{manualChunks:{three:['three'],charts:['recharts']}}}},plugins:[react()],server:{host:'0.0.0.0',proxy:{'/api':'http://127.0.0.1:8000','/assets':'http://127.0.0.1:8000'}}})
