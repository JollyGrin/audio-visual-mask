import puppeteer from 'puppeteer';
import fs from 'fs';
import path from 'path';

async function convertSVGtoMask(svgPath, outputPath, size = 1024) {
  console.log(`Converting ${svgPath} to PNG mask...`);
  
  // Read the SVG file
  const svgContent = fs.readFileSync(svgPath, 'utf-8');
  
  // Extract SVG dimensions
  const viewBoxMatch = svgContent.match(/viewBox="([^"]+)"/);
  const widthMatch = svgContent.match(/width="([^"]+)"/);
  const heightMatch = svgContent.match(/height="([^"]+)"/);
  
  let svgWidth = 756; // Default from your SVG
  let svgHeight = 504;
  
  if (widthMatch && heightMatch) {
    svgWidth = parseFloat(widthMatch[1]);
    svgHeight = parseFloat(heightMatch[1]);
  } else if (viewBoxMatch) {
    const [, , vbWidth, vbHeight] = viewBoxMatch[1].split(' ').map(parseFloat);
    svgWidth = vbWidth;
    svgHeight = vbHeight;
  }
  
  const aspectRatio = svgWidth / svgHeight;
  
  // Calculate output dimensions while preserving aspect ratio
  let outputWidth, outputHeight;
  if (aspectRatio > 1) {
    // Wider than tall
    outputWidth = size;
    outputHeight = Math.round(size / aspectRatio);
  } else {
    // Taller than wide
    outputHeight = size;
    outputWidth = Math.round(size * aspectRatio);
  }
  
  // Create HTML with the SVG
  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <style>
        body {
          margin: 0;
          padding: 0;
          background: transparent;
          display: flex;
          align-items: center;
          justify-content: center;
          width: ${outputWidth}px;
          height: ${outputHeight}px;
        }
        svg {
          width: 100%;
          height: 100%;
        }
        /* Make all SVG elements white for the mask */
        svg * {
          fill: white !important;
          stroke: white !important;
        }
      </style>
    </head>
    <body>
      ${svgContent}
    </body>
    </html>
  `;
  
  const browser = await puppeteer.launch({ 
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });
  
  const page = await browser.newPage();
  await page.setViewport({ width: outputWidth, height: outputHeight, deviceScaleFactor: 2 });
  await page.setContent(html, { waitUntil: 'networkidle0' });
  
  // Take screenshot with transparent background
  const screenshot = await page.screenshot({
    type: 'png',
    omitBackground: true,
    clip: { x: 0, y: 0, width: outputWidth, height: outputHeight }
  });
  
  await browser.close();
  
  // Save the PNG
  fs.writeFileSync(outputPath, screenshot);
  console.log(`Logo mask saved to: ${outputPath} (${outputWidth}x${outputHeight})`);
}

// Command line usage
const args = process.argv.slice(2);
if (args.length < 2) {
  console.log('Usage: node convert-svg-to-mask.js <input.svg> <output.png> [size]');
  console.log('Example: node convert-svg-to-mask.js logo.svg public/logo-mask.png 1024');
  process.exit(1);
}

const inputSVG = args[0];
const outputPNG = args[1];
const size = parseInt(args[2]) || 1024;

if (!fs.existsSync(inputSVG)) {
  console.error(`Error: SVG file not found: ${inputSVG}`);
  process.exit(1);
}

convertSVGtoMask(inputSVG, outputPNG, size)
  .then(() => console.log('Conversion complete!'))
  .catch(err => {
    console.error('Conversion failed:', err);
    process.exit(1);
  });