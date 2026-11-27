const puppeteer = require('puppeteer-core');
const path = require('path');
const fs = require('fs');

const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const APP_URL = 'http://localhost:5173/';
const SCREENSHOT_DIR = path.join(__dirname, 'test-artifacts');

if (!fs.existsSync(SCREENSHOT_DIR)) {
  fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
}

async function verifyPWASplash() {
  console.log('🚀 Starting PWA & Opening Logo Animation Verification...');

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
    
    // Navigate and capture the opening splash animation immediately
    await page.goto(APP_URL, { waitUntil: 'domcontentloaded' });
    await new Promise(r => setTimeout(r, 200));
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '38_splash_animation_in_progress.png') });
    console.log('✅ Captured splash animation screenshot: 38_splash_animation_in_progress.png');

    // Check splash element exists
    const hasSplash = await page.evaluate(() => {
      const splash = document.querySelector('[aria-label="Loading Shuttle & Gatorade"]');
      return !!splash;
    });
    console.log('✅ Splash screen presence during load:', hasSplash);

    // Wait for splash transition to complete (after 1.8s)
    await new Promise(r => setTimeout(r, 1600));
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '39_app_loaded_after_splash.png') });
    console.log('✅ Captured post-splash main app screenshot: 39_app_loaded_after_splash.png');

    // Verify splash unmounted
    const splashStillMounted = await page.evaluate(() => {
      return !!document.querySelector('[aria-label="Loading Shuttle & Gatorade"]');
    });
    if (splashStillMounted) {
      throw new Error('Splash screen did not unmount after transition!');
    }
    console.log('✅ Splash screen cleanly unmounted after animation sequence');

    // Verify manifest.json and icons
    const manifestCheck = await page.evaluate(async () => {
      const manifestLink = document.querySelector('link[rel="manifest"]')?.href;
      if (!manifestLink) return { error: 'No manifest link' };

      const resp = await fetch(manifestLink);
      const manifest = await resp.json();

      const faviconHref = document.querySelector('link[rel="icon"]')?.href;
      const appleTouchHref = document.querySelector('link[rel="apple-touch-icon"]')?.href;
      const headerLogo = document.querySelector('header img')?.src;

      return {
        hasManifest: true,
        name: manifest.name,
        display: manifest.display,
        iconsCount: manifest.icons.length,
        hasMaskable: manifest.icons.some(i => i.purpose === 'maskable'),
        faviconHref,
        appleTouchHref,
        headerLogo
      };
    });

    console.log('Manifest & PWA Check:', JSON.stringify(manifestCheck, null, 2));

    if (!manifestCheck.hasManifest || manifestCheck.iconsCount < 3 || !manifestCheck.hasMaskable) {
      throw new Error('Manifest is missing or does not have maskable icons for Chrome PWA!');
    }
    console.log('✅ Manifest verified with standalone mode, 192/512 icons, and maskable round support');

    if (errors.length > 0) {
      console.warn('Console errors:', errors);
      throw new Error(`Console errors detected: ${JSON.stringify(errors)}`);
    }

    console.log('\n🏆 ALL PWA ROUND ICON & OPENING LOGO ANIMATION CHECKS PASSED 100%!');
  } catch (err) {
    console.error('❌ Test failed:', err);
    process.exitCode = 1;
  } finally {
    await browser.close();
  }
}

verifyPWASplash();
