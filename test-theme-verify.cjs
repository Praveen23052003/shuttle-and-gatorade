const puppeteer = require('puppeteer-core');
const path = require('path');
const fs = require('fs');

const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const APP_URL = 'http://localhost:5173/';
const SCREENSHOT_DIR = path.join(__dirname, 'test-artifacts');

if (!fs.existsSync(SCREENSHOT_DIR)) {
  fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
}

async function verifyFavicon() {
  console.log('⚡ Verifying Shuttle & Gatorade Favicon & Navbar Logo...');

  const browser = await puppeteer.launch({
    executablePath: CHROME_PATH,
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-gpu'],
  });

  const page = await browser.newPage();
  try {
    await page.setViewport({ width: 412, height: 915, isMobile: true, hasTouch: true });
    await page.goto(APP_URL, { waitUntil: 'networkidle0' });
    await new Promise(r => setTimeout(r, 400));

    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '37_verified_shuttle_gatorade_favicon.png') });
    console.log('✅ Mobile screenshot saved: 37_verified_shuttle_gatorade_favicon.png');

    const details = await page.evaluate(() => {
      const favicon = document.querySelector('link[rel="icon"]')?.href;
      const appleTouch = document.querySelector('link[rel="apple-touch-icon"]')?.href;
      const logoImg = document.querySelector('header img')?.src;
      const title = document.title;
      return { favicon, appleTouch, logoImg, title };
    });

    console.log('Verification Details:', JSON.stringify(details, null, 2));

    if (!details.favicon || !details.favicon.includes('/favicon.png')) {
      throw new Error('Favicon link is missing or not pointing to /favicon.png');
    }
    console.log('✅ Favicon successfully points to /favicon.png');

    if (!details.logoImg || !details.logoImg.includes('/favicon.png')) {
      throw new Error('Navbar header logo missing or not pointing to /favicon.png');
    }
    console.log('✅ Navbar logo badge successfully renders the new emblem');

    console.log('\n🎉 NEW SHUTTLE & GATORADE FAVICON VERIFIED 100%!');
  } catch (err) {
    console.error('❌ Failed:', err);
    process.exitCode = 1;
  } finally {
    await browser.close();
  }
}

verifyFavicon();
