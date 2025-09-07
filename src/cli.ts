#!/usr/bin/env node

const { Command } = require('commander');
const { promises: fs } = require('fs');
const path = require('path');
const { analyzeAudio } = require('./audio/analyzeAudio');
const { launchPuppeteer } = require('./render/launchPuppeteer');
const { bootstrapPage } = require('./render/pageBootstrap');
const { renderFrames } = require('./render/frameRenderer');
const { encodeVideo } = require('./render/videoEncoder');
const { defaultConfig } = require('./config');


const program = new Command();

program
  .name('audio-reactive-logo')
  .description('Generate audio-reactive logo animations')
  .version('1.0.0')
  .requiredOption('--audio <path>', 'Path to audio file (mp3/wav/flac/ogg)')
  .option('--mask <path>', 'Path to logo mask image', './public/logo-mask.png')
  .option('--out <path>', 'Output video path', './exports/output.mp4')
  .option('--fps <number>', 'Frames per second', '60')
  .option('--width <number>', 'Video width', '1920')
  .option('--height <number>', 'Video height', '1080')
  .option('--start <number>', 'Start time in seconds', '0')
  .option('--duration <number>', 'Duration in seconds (0 = full length)', '0')
  .option('--preset <path>', 'JSON config preset path')
  .option('--no-cleanup', 'Keep frame files after encoding')
  .option('--headless', 'Run browser in headless mode', true);

program.parse(process.argv);

const options = program.opts();

async function main() {
  try {
    console.log('Audio-Reactive Logo Video Generator');
    console.log('====================================');

    const audioPath = path.resolve(options.audio);
    const maskPath = path.resolve(options.mask);
    const outputPath = path.resolve(options.out);
    const fps = parseInt(options.fps);
    const width = parseInt(options.width);
    const height = parseInt(options.height);
    const start = parseFloat(options.start);
    const duration = parseFloat(options.duration);

    await fs.access(audioPath);
    await fs.access(maskPath);

    let config = defaultConfig;
    if (options.preset) {
      const presetPath = path.resolve(options.preset);
      const presetData = await fs.readFile(presetPath, 'utf-8');
      config = JSON.parse(presetData);
    }

    console.log(`\nInput audio: ${audioPath}`);
    console.log(`Logo mask: ${maskPath}`);
    console.log(`Output: ${outputPath}`);
    console.log(`Resolution: ${width}x${height} @ ${fps}fps`);
    if (duration > 0) {
      console.log(`Duration: ${duration}s (starting at ${start}s)`);
    }

    console.log('\n1. Analyzing audio...');
    const features = await analyzeAudio(audioPath, config, fps, start, duration);
    console.log(`   Duration: ${features.duration.toFixed(2)}s`);
    console.log(`   Total frames: ${features.frames}`);
    console.log(`   Beats detected: ${Array.from(features.beat).filter(b => b > 0).length}`);

    console.log('\n2. Launching browser...');
    const { browser, page } = await launchPuppeteer({
      headless: options.headless,
      width,
      height
    });

    console.log('\n3. Initializing renderer...');
    await bootstrapPage(page, width, height, fps, maskPath, features, config);

    console.log('\n4. Rendering frames...');
    const outputDir = path.dirname(outputPath);
    await renderFrames({
      page,
      outputDir,
      totalFrames: features.frames,
      framesChunk: config.render.framesChunk,
      onProgress: (current, total) => {
        const percent = Math.round((current / total) * 100);
        process.stdout.write(`\r   Progress: ${percent}% (${current}/${total} frames)`);
      }
    });
    console.log('\n   Rendering complete!');

    await browser.close();

    console.log('\n5. Encoding video...');
    await encodeVideo({
      framesDir: path.join(outputDir, 'frames'),
      audioPath,
      outputPath,
      fps,
      width,
      height,
      duration: features.duration,
      cleanupFrames: options.cleanup !== false
    });

    console.log('\n✨ Done! Your video is ready at:', outputPath);
    process.exit(0);
  } catch (error) {
    console.error('\n❌ Error:', error.message);
    if (error.code === 'ENOENT') {
      console.error('   File not found. Please check your file paths.');
      process.exit(1);
    } else if (error.message.includes('audio')) {
      process.exit(2);
    } else if (error.message.includes('render')) {
      process.exit(3);
    } else if (error.message.includes('ffmpeg')) {
      process.exit(4);
    } else {
      process.exit(1);
    }
  }
}

main();