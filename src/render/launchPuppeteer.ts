const puppeteer = require('puppeteer');

interface PuppeteerOptions {
  headless?: boolean;
  width: number;
  height: number;
}

async function launchPuppeteer(options) {
  const browser = await puppeteer.launch({
    headless: options.headless !== false,
    args: [
      '--no-sandbox',
      '--disable-setuid-sandbox',
      '--disable-dev-shm-usage',
      '--disable-accelerated-2d-canvas',
      '--no-first-run',
      '--no-zygote',
      '--disable-gpu'
    ]
  });

  const page = await browser.newPage();
  await page.setViewport({
    width: options.width,
    height: options.height,
    deviceScaleFactor: 1
  });

  return { browser, page };
}

module.exports = { launchPuppeteer };