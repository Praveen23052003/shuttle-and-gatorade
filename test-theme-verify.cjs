const puppeteer = require('puppeteer-core');
const path = require('path');
const fs = require('fs');

const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const APP_URL = 'http://localhost:5173/';
const SCREENSHOT_DIR = path.join(__dirname, 'test-artifacts');

if (!fs.existsSync(SCREENSHOT_DIR)) {
  fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
}

async function verifyDarkTheme() {
  console.log('🏸 Verifying Dark Badminton Court Theme Rollback...');

  const browser = await puppeteer.launch({
    executablePath: CHROME_PATH,
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-gpu'],
  });

  const page = await browser.newPage();
  const errors = [];

  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      errors.push(msg.text());
    }
  });

  try {
    await page.setViewport({ width: 412, height: 915, isMobile: true, hasTouch: true });
    await page.goto(APP_URL, { waitUntil: 'networkidle0' });
    await new Promise(r => setTimeout(r, 400));

    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '33_dark_theme_restored.png') });
    console.log('✅ Mobile screenshot saved: 33_dark_theme_restored.png');

    const details = await page.evaluate(() => {
      const body = document.body;
      const bodyBg = window.getComputedStyle(body).backgroundColor;
      const hasAuraLayer = !!document.querySelector('.aura-layer-1');
      const favicon = document.querySelector('link[rel="icon"]')?.href;

      return {
        bodyBg,
        hasAuraLayer,
        favicon,
      };
    });

    console.log('Restored Theme Details:', JSON.stringify(details, null, 2));

    // Verify Body is dark #0b1410 (rgb(11, 20, 16))
    if (!details.bodyBg.includes('11, 20, 16')) {
      throw new Error(`Expected dark court background rgb(11, 20, 16), got: ${details.bodyBg}`);
    }
    console.log('✅ Dark court background rgb(11, 20, 16) verified');

    // Verify Aura layer is removed
    if (details.hasAuraLayer) {
      throw new Error('Aura layer should not exist in old theme!');
    }
    console.log('✅ Aura gradient layers cleanly removed');

    // Verify Favicon remains pointing to the custom logo
    if (!details.favicon || !details.favicon.includes('favicon.png')) {
      throw new Error(`Favicon is not favicon.png: ${details.favicon}`);
    }
    console.log('✅ Favicon is intact: favicon.png');

    console.log('\n🎉 ALL DARK THEME ROLLBACK CHECKS PASSED 100%!');
  } catch (err) {
    console.error('❌ Failed:', err);
    process.exitCode = 1;
  } finally {
    await browser.close();
  }
}

verifyDarkTheme();
