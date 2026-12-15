import { defineConfig } from 'vite';

const proxy = {
  '/health': 'http://127.0.0.1:8000',
  '/api': 'http://127.0.0.1:8000',
};

export default defineConfig({
  server: { proxy },
  preview: { proxy },
  build: {
    rollupOptions: { output: { manualChunks: { three: ['three'] } } },
  },
});
