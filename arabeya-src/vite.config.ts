import { defineConfig } from 'vitest/config';

// البناء النهائي بيطلع في فولدر اللعبة على الموقع (ملفات ثابتة تشتغل على GitHub Pages)
export default defineConfig({
  base: './',
  build: {
    outDir: '../Arabeya-Ta3bana-v9',
    emptyOutDir: true,
    target: 'es2022',
    chunkSizeWarningLimit: 900,
  },
  test: { environment: 'node' },
});
