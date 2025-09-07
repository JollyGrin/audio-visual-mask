import esbuild from 'esbuild';
import { readFileSync } from 'fs';
import path from 'path';

const vertexShader = readFileSync('./src/web/shader/vertex.glsl', 'utf-8');
const fragmentShader = readFileSync('./src/web/shader/fragment.glsl', 'utf-8');

await esbuild.build({
  entryPoints: ['src/cli.ts'],
  bundle: true,
  platform: 'node',
  target: 'node18',
  outfile: 'dist/cli.js',
  format: 'cjs',
  external: ['puppeteer', 'ffmpeg-static'],
  sourcemap: true,
  minify: false,
  define: {
    '__VERTEX_SHADER__': JSON.stringify(vertexShader),
    '__FRAGMENT_SHADER__': JSON.stringify(fragmentShader)
  }
}).catch(() => process.exit(1));