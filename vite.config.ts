import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  // npm run dev mở cho cả mạng Wi-Fi: chặn work/ (ảnh gốc, khóa, lời chúc). Bốn mục đầu là mặc định của Vite, ghi đè thì phải chép lại.
  server: { fs: { deny: ['.env', '.env.*', '*.{crt,pem}', '**/.git/**', '**/work/**'] } },
  build: { rollupOptions: { input: { main: 'index.html', link: 'tao-link.html' } } },
});
