import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// 前端开发服务器与构建配置；端口只在本机调试时使用，部署由统一网关代理。
export default defineConfig({
  plugins: [react()],
  server: { port: 5188 },
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: ['./tests/setup.ts'],
    css: false,
    include: ['tests/**/*.test.{ts,tsx}']
  }
} as never);
