// 用 vite 把页面构建成可在文件系统里直接运行的静态产物（仅用于截图取证）
import { build } from 'vite';
import react from '@vitejs/plugin-react';

await build({
  configFile: false,
  base: './',
  plugins: [react()],
  root: process.cwd(),
  logLevel: 'warn',
  build: {
    outDir: 'dist-standalone',
    emptyOutDir: true,
    rollupOptions: {
      input: { main: 'index.html', quote: 'quote.html' }
    }
  }
});
console.log('standalone build ok');
