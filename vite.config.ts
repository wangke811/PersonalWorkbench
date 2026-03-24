import path from 'node:path'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import electron from 'vite-plugin-electron/simple'
import renderer from 'vite-plugin-electron-renderer'

export default defineConfig({
  plugins: [
    react(),
    renderer(),
    electron({
      main: {
        entry: 'electron/main.ts',
      },
      // package.json 为 "type":"module" 时：同目录 .js 会被当作 ESM，Electron 用 require() 加载 preload 会报错。
      // 输出为 .cjs 明确为 CommonJS，与 Rollup format:'cjs' 一致。
      preload: {
        input: 'electron/preload.ts',
        vite: {
          build: {
            rollupOptions: {
              output: {
                format: 'cjs',
                entryFileNames: 'preload.cjs',
                chunkFileNames: 'preload-[name].cjs',
              },
            },
          },
        },
      },
    }),
  ],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  build: {
    outDir: 'dist',
  },
})
