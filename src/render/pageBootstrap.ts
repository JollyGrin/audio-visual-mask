const { promises: fs } = require('fs');
const path = require('path');

declare const __VERTEX_SHADER__: string | undefined;
declare const __FRAGMENT_SHADER__: string | undefined;


interface InitData {
  width: number;
  height: number;
  fps: number;
  maskDataUrl: string;
  features: {
    level: number[];
    bass: number[];
    mid: number[];
    treble: number[];
    beat: number[];
  };
  preset: Config;
}

async function bootstrapPage(
  page: Page,
  width: number,
  height: number,
  fps: number,
  maskPath: string,
  features: AudioFeatures,
  preset: Config
): Promise<void> {
  const maskBuffer = await fs.readFile(maskPath);
  const maskDataUrl = `data:image/png;base64,${maskBuffer.toString('base64')}`;

  const initData: InitData = {
    width,
    height,
    fps,
    maskDataUrl,
    features: {
      level: Array.from(features.level),
      bass: Array.from(features.bass),
      mid: Array.from(features.mid),
      treble: Array.from(features.treble),
      beat: Array.from(features.beat)
    },
    preset
  };

  const rootDir = path.join(process.cwd(), 'src');
  const htmlPath = path.join(rootDir, 'web', 'index.html');
  const html = await fs.readFile(htmlPath, 'utf-8');
  
  const entryPath = path.join(rootDir, 'web', 'entry-canvas.js');
  const entryScript = await fs.readFile(entryPath, 'utf-8');
  
  const vertexShader = __VERTEX_SHADER__ || await fs.readFile(path.join(rootDir, 'web', 'shader', 'vertex.glsl'), 'utf-8');
  const fragmentShader = __FRAGMENT_SHADER__ || await fs.readFile(path.join(rootDir, 'web', 'shader', 'fragment.glsl'), 'utf-8');

  const modifiedHtml = html.replace(
    '<script src="entry.js"></script>',
    `<script>
      window.__INIT__ = ${JSON.stringify(initData)};
      window.__VERTEX_SHADER__ = ${JSON.stringify(vertexShader)};
      window.__FRAGMENT_SHADER__ = ${JSON.stringify(fragmentShader)};
    </script>
    <script>${entryScript}</script>`
  );
  
  // Debug: save the generated HTML to see what's happening
  await fs.writeFile('debug.html', modifiedHtml);

  await page.setContent(modifiedHtml, { waitUntil: 'domcontentloaded' });
  
  // Enable console logging
  page.on('console', (msg) => {
    console.log('PAGE LOG:', msg.text());
  });
  
  page.on('pageerror', (err) => {
    console.log('PAGE ERROR:', err.message);
  });
  
  // Give some time for the mask to load
  await new Promise(resolve => setTimeout(resolve, 2000));
  
  await page.waitForFunction(
    () => window.renderFrame !== undefined,
    { timeout: 5000 }
  );
}

module.exports = { bootstrapPage };