import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';

const core = fileURLToPath(new URL('./src/core', import.meta.url));

function redirectLib(): Plugin {
  return {
    name: 'redirect-lib',
    enforce: 'pre',
    async resolveId(source, importer, options) {
      if (!importer || importer.includes('node_modules')) return null;
      const m = source.match(/^(?:\.{1,2}\/)+lib\/(.+)$/);
      if (!m) return null;
      return this.resolve(`${core}/${m[1]}`, importer, { ...options, skipSelf: true });
    },
  };
}

export default defineConfig({ plugins: [redirectLib(), react()] });
