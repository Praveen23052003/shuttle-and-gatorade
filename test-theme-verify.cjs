const puppeteer = require('puppeteer-core');
const path = require('path');
const fs = require('fs');

const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const APP_URL = 'http://localhost:5173/';
const SCREENSHOT_DIR = path.join(__dirname, 'test-artifacts');

if (!fs.existsSync(SCREENSHOT_DIR)) {
  fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
}

async function verifyTheme() {
  console.log('🎨 Verifying Lavender Haze Aura Theme and BETMINTON Favicon...');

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
    // 1. Mobile Check
    await page.setViewport({ width: 412, height: 915, isMobile: true, hasTouch: true });
    await page.goto(APP_URL, { waitUntil: 'networkidle0' });
    await new Promise(r => setTimeout(r, 600));

    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '30_lavender_haze_mobile.png') });
    console.log('✅ Mobile screenshot saved: 30_lavender_haze_mobile.png');

    // 2. Computed Style Verification
    const details = await page.evaluate(() => {
      const body = document.body;
      const bodyStyle = window.getComputedStyle(body);
      const container = document.querySelector('.aura-bg');
      const containerStyle = container ? window.getComputedStyle(container) : null;
      const l1 = document.querySelector('.aura-layer-1');
      const l1Style = l1 ? window.getComputedStyle(l1) : null;
      const l2 = document.querySelector('.aura-layer-2');
      const l3 = document.querySelector('.aura-layer-3');
      const l4 = document.querySelector('.aura-layer-4');
      const l4Style = l4 ? window.getComputedStyle(l4) : null;

      const favicon = document.querySelector('link[rel="icon"]')?.href;
      const logoImg = document.querySelector('header img')?.src;

      return {
        bodyBg: bodyStyle.backgroundColor,
        containerBg: containerStyle?.backgroundColor,
        hasAllLayers: !!(l1 && l2 && l3 && l4),
        l1Blend: l1Style?.mixBlendMode,
        l1Blur: l1Style?.filter,
        l4Blend: l4Style?.mixBlendMode,
        l4Blur: l4Style?.filter,
        favicon,
        logoImg,
      };
    });

    console.log('Theme Inspection Results:', JSON.stringify(details, null, 2));

    // Verify Body Background is #faf8f2 (rgb(250, 248, 242))
    if (!details.bodyBg.includes('250, 248, 242') && !details.bodyBg.includes('#faf8f2')) {
      throw new Error(`Body background color is not #faf8f2! Got: ${details.bodyBg}`);
    }
    console.log('✅ Base body background color verified: #faf8f2');

    // Verify container has no background color (transparent)
    if (details.containerBg && !details.containerBg.includes('rgba(0, 0, 0, 0)') && details.containerBg !== 'transparent') {
      throw new Error(`Container has non-transparent background: ${details.containerBg}`);
    }
    console.log('✅ Gradient container verified transparent (compositing against body)');

    // Verify all 4 layers
    if (!details.hasAllLayers) {
      throw new Error('Missing one or more aura layers!');
    }
    console.log('✅ All 4 Aura layers present');

    // Verify Layer 4 mix-blend-mode: multiply
    if (details.l4Blend !== 'multiply') {
      throw new Error(`Layer 4 mix-blend-mode should be multiply! Got: ${details.l4Blend}`);
    }
    console.log('✅ Layer 4 mix-blend-mode: multiply verified');

    // Verify Favicon
    if (!details.favicon || !details.favicon.includes('favicon.png')) {
      throw new Error(`Favicon link missing or invalid: ${details.favicon}`);
    }
    console.log('✅ Favicon verified pointing to /favicon.png (BETMINTON logo)');

    // 3. Desktop Check
    await page.setViewport({ width: 1280, height: 800, isMobile: false });
    await new Promise(r => setTimeout(r, 400));
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '31_lavender_haze_desktop.png') });
    console.log('✅ Desktop screenshot saved: 31_lavender_haze_desktop.png');

    // 4. Standings tab screenshot with Lavender Haze
    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('nav button'));
      const stdBtn = btns.find(b => b.textContent && b.textContent.includes('Standings'));
      if (stdBtn) stdBtn.click();
    });
    await new Promise(r => setTimeout(r, 400));
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '32_standings_lavender_haze.png') });
    console.log('✅ Standings tab screenshot saved: 32_standings_lavender_haze.png');

    if (errors.length > 0) {
      console.warn('Console errors:', errors);
      throw new Error('Console errors encountered');
    }

    console.log('\n🎉 ALL LAVENDER HAZE AURA THEME & FAVICON CHECKS PASSED 100%!');
  } catch (err) {
    console.error('❌ Theme verification failed:', err);
    process.exitCode = 1;
  } finally {
    await browser.close();
  }
}

verifyTheme();
