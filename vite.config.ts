import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { resolve } from 'path';
import { copyFileSync, mkdirSync, existsSync } from 'fs';

export default defineConfig({
  plugins: [
    react(),
    {
      name: 'copy-manifest',
      closeBundle() {
        const publicDir = resolve(__dirname, 'public');
        const distDir = resolve(__dirname, 'dist');
        const srcDir = resolve(__dirname, 'src');
        
        // Copy manifest.json
        copyFileSync(
          resolve(publicDir, 'manifest.json'),
          resolve(distDir, 'manifest.json')
        );
        
        // Copy popup.html
        copyFileSync(
          resolve(publicDir, 'popup.html'),
          resolve(distDir, 'popup.html')
        );
        
        // Copy feedback-popup.html
        copyFileSync(
          resolve(publicDir, 'feedback-popup.html'),
          resolve(distDir, 'feedback-popup.html')
        );
        
        // Copy devtools.html files
        const devtoolsDir = resolve(distDir, 'devtools');
        if (!existsSync(devtoolsDir)) {
          mkdirSync(devtoolsDir, { recursive: true });
        }
        copyFileSync(
          resolve(publicDir, 'devtools/devtools.html'),
          resolve(devtoolsDir, 'devtools.html')
        );
        copyFileSync(
          resolve(srcDir, 'devtools/panel.html'),
          resolve(devtoolsDir, 'panel.html')
        );
        
        // Copy icons (if they exist)
        try {
          copyFileSync(resolve(publicDir, 'icon16.png'), resolve(distDir, 'icon16.png'));
          copyFileSync(resolve(publicDir, 'icon48.png'), resolve(distDir, 'icon48.png'));
          copyFileSync(resolve(publicDir, 'icon128.png'), resolve(distDir, 'icon128.png'));
        } catch (e) {
          console.log('Icons not found, skipping...');
        }
      },
    },
  ],
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    rollupOptions: {
      input: {
        background: resolve(__dirname, 'src/background/serviceWorker.ts'),
        devtools: resolve(__dirname, 'src/devtools/devtools.ts'),
        panel: resolve(__dirname, 'src/devtools/panel.tsx'),
        'feedback-popup': resolve(__dirname, 'public/feedback-popup.js'),
      },
      output: {
        entryFileNames: (chunkInfo) => {
          if (chunkInfo.name === 'background') {
            return 'background/serviceWorker.js';
          }
          if (chunkInfo.name === 'devtools') {
            return 'devtools/devtools.js';
          }
          if (chunkInfo.name === 'panel') {
            return 'devtools/panel.js';
          }
          if (chunkInfo.name === 'feedback-popup') {
            return 'feedback-popup.js';
          }
          return 'assets/[name]-[hash].js';
        },
        chunkFileNames: 'assets/[name]-[hash].js',
        assetFileNames: (assetInfo) => {
          if (assetInfo.name?.endsWith('.css')) {
            return 'devtools/[name].[ext]';
          }
          return 'assets/[name]-[hash].[ext]';
        },
      },
    },
  },
});
