const puppeteer = require('puppeteer');

interface PuppeteerOptions {
  headless?: boolean;
  width: number;
  height: number;
}

async function launchPuppeteer(options) {
  const browser = await puppeteer.launch({
    headless: 'new',
    args: [
      '--no-sandbox',
      '--disable-setuid-sandbox',
      '--disable-dev-shm-usage',
      '--no-first-run',
      '--no-zygote',
      '--use-gl=swiftshader',
      '--disable-web-security',
      '--disable-features=IsolateOrigins',
      '--disable-site-isolation-trials'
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