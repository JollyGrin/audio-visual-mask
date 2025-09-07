const { execa } = require('execa');
const ffmpegPath = require('ffmpeg-static');
const path = require('path');
const { promises: fs } = require('fs');

interface EncodeOptions {
  framesDir: string;
  audioPath: string;
  outputPath: string;
  fps: number;
  width: number;
  height: number;
  duration?: number;
  crf?: number;
  preset?: string;
  cleanupFrames?: boolean;
}

async function encodeVideo(options: EncodeOptions): Promise<void> {
  const {
    framesDir,
    audioPath,
    outputPath,
    fps,
    width,
    height,
    duration,
    crf = 18,
    preset = 'veryslow',
    cleanupFrames = true
  } = options;

  if (!ffmpegPath) {
    throw new Error('ffmpeg-static not found');
  }

  const outputDir = path.dirname(outputPath);
  await fs.mkdir(outputDir, { recursive: true });

  const framePattern = path.join(framesDir, 'frame_%04d.png');

  const args = [
    '-y',
    '-framerate', String(fps),
    '-i', framePattern,
    '-i', audioPath,
    '-c:v', 'libx264',
    '-pix_fmt', 'yuv420p',
    '-crf', String(crf),
    '-preset', preset,
    '-c:a', 'aac',
    '-b:a', '192k',
    '-map', '0:v:0',
    '-map', '1:a:0',
    ...(duration ? ['-t', String(duration)] : ['-shortest']),
    '-s', `${width}x${height}`,
    outputPath
  ];

  console.log('Encoding video with ffmpeg...');
  console.log('Command:', ffmpegPath, args.join(' '));

  try {
    await execa(ffmpegPath, args, { 
      stdio: 'inherit',
      timeout: 600000
    });

    console.log(`Video saved to: ${outputPath}`);

    if (cleanupFrames) {
      console.log('Cleaning up frame files...');
      await fs.rm(framesDir, { recursive: true, force: true });
    }
  } catch (error) {
    console.error('FFmpeg encoding failed:', error);
    throw error;
  }
}

module.exports = { encodeVideo };