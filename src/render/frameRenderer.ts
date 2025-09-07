const { promises: fs } = require('fs');
const path = require('path');

interface RenderOptions {
  page: Page;
  outputDir: string;
  totalFrames: number;
  framesChunk: number;
  onProgress?: (current: number, total: number) => void;
}

async function renderFrames(options: RenderOptions): Promise<void> {
  const { page, outputDir, totalFrames, framesChunk, onProgress } = options;

  await fs.mkdir(outputDir, { recursive: true });
  
  const frameDir = path.join(outputDir, 'frames');
  await fs.mkdir(frameDir, { recursive: true });

  for (let i = 0; i < totalFrames; i += framesChunk) {
    const chunkEnd = Math.min(i + framesChunk, totalFrames);
    const promises: Promise<void>[] = [];

    for (let j = i; j < chunkEnd; j++) {
      promises.push(renderSingleFrame(page, frameDir, j));
    }

    await Promise.all(promises);

    if (onProgress) {
      onProgress(chunkEnd, totalFrames);
    }
  }
}

async function renderSingleFrame(page: Page, frameDir: string, frameIndex: number): Promise<void> {
  const dataUrl = await page.evaluate((index) => {
    return (window as any).renderFrame(index);
  }, frameIndex);

  if (!dataUrl || !dataUrl.startsWith('data:image/png;base64,')) {
    throw new Error(`Invalid data URL for frame ${frameIndex}`);
  }

  const base64Data = dataUrl.split(',')[1];
  const buffer = Buffer.from(base64Data, 'base64');
  
  const paddedIndex = frameIndex.toString().padStart(4, '0');
  const framePath = path.join(frameDir, `frame_${paddedIndex}.png`);
  
  await fs.writeFile(framePath, buffer);
}

function getFramePath(frameDir: string, frameIndex: number): string {
  const paddedIndex = frameIndex.toString().padStart(4, '0');
  return path.join(frameDir, `frame_${paddedIndex}.png`);
}

module.exports = { renderFrames, getFramePath };