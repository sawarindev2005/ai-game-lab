import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// base './' = ไฟล์ build ใช้ path แบบ relative เอาไปวางเว็บไหนก็ได้
export default defineConfig({
  plugins: [react()],
  base: './',
});
