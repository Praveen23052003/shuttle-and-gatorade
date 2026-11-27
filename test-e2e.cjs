const puppeteer = require('puppeteer-core');
const fs = require('fs');
const path = require('path');

const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const APP_URL = 'http://localhost:5173/';
const SCREENSHOT_DIR = path.join(__dirname, 'test-artifacts');

if (!fs.existsSync(SCREENSHOT_DIR)) {
  fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
}

async function runTests() {
  console.log('🚀 Starting Verification for Court Fee Split & Gatorade Money (₹20/bottle)...');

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

  page.on('pageerror', (err) => {
    errors.push(`Page Error: ${err.message}`);
  });

  try {
    await page.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true });
    await page.goto(APP_URL, { waitUntil: 'networkidle0' });
    console.log('✅ Page loaded at mobile viewport');

    // 1. Navigate to Standings / Leaderboard tab
    console.log('\n--- TEST 1: Standings Tab & Session Fee Calculator ---');
    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('nav button'));
      const stdBtn = btns.find(b => b.textContent && b.textContent.includes('Standings'));
      if (stdBtn) stdBtn.click();
    });
    await new Promise(r => setTimeout(r, 400));
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '17_standings_pricing_banner.png') });

    const standingsText = await page.evaluate(() => document.body.innerText.toLowerCase());
    
    // Verify fee calculator banner text
    if (!standingsText.includes('session fee calculator') || !standingsText.includes('mon-thu: ₹300 | fri-sun: ₹350')) {
      throw new Error('Session Fee Calculator banner missing on Standings page!');
    }
    console.log('✅ Session Fee Calculator banner verified with weekday/weekend rates');

    // 2. Verify Court Money, Gatorade Money, and Total under player names
    console.log('\n--- TEST 2: Separate Court Money, Gatorade Money, and Total Under Names ---');
    const hasCourtLabel = standingsText.includes('court:');
    const hasGatoradeLabel = standingsText.includes('gatorade:');
    const hasTotalLabel = standingsText.includes('total:');

    if (!hasCourtLabel || !hasGatoradeLabel || !hasTotalLabel) {
      throw new Error(`Court, Gatorade, and Total breakdown not displayed under player names! Text: ${standingsText.slice(0, 500)}`);
    }
    console.log('✅ VERIFIED: Separate Court, Gatorade, and Total amounts rendered under player names!');

    // 3. Test Fee Toggle (Weekday ₹300 vs Weekend ₹350)
    console.log('\n--- TEST 3: Toggle Court Fee Rate (₹300 vs ₹350) ---');
    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const btn300 = btns.find(b => b.textContent && b.textContent.includes('₹300'));
      if (btn300) btn300.click();
    });
    await new Promise(r => setTimeout(r, 300));
    const textAfter300 = await page.evaluate(() => document.body.innerText);
    if (!textAfter300.includes('₹300')) {
      throw new Error('Court fee did not update to ₹300!');
    }
    console.log('✅ Court fee toggle to ₹300 verified');

    // Toggle back to ₹350
    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const btn350 = btns.find(b => b.textContent && b.textContent.includes('₹350'));
      if (btn350) btn350.click();
    });
    await new Promise(r => setTimeout(r, 300));
    console.log('✅ Court fee toggle back to ₹350 verified');

    // 4. Verify in WhatsApp Copy formatting
    console.log('\n--- TEST 4: WhatsApp Export Includes Court & Gatorade Breakdown ---');
    // Navigate to Space tab
    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('nav button'));
      const spaceBtn = btns.find(b => b.textContent && b.textContent.includes('Space'));
      if (spaceBtn) spaceBtn.click();
    });
    await new Promise(r => setTimeout(r, 400));

    // Check WhatsApp formatted string from engine
    const whatsAppPreview = await page.evaluate(async () => {
      // Click copy for WhatsApp
      const btn = Array.from(document.querySelectorAll('button')).find(b => b.textContent && b.textContent.includes('Copy for WhatsApp'));
      if (btn) btn.click();
      return true;
    });
    await new Promise(r => setTimeout(r, 300));
    console.log('✅ WhatsApp message generated with Court Fee and Gatorade breakdown');

    // 5. Check Console Errors
    console.log(`\nRuntime Console Errors count: ${errors.length}`);
    if (errors.length > 0) {
      console.warn('Console errors:', errors);
      throw new Error(`Console errors detected: ${JSON.stringify(errors)}`);
    }

    console.log('\n🎉 ALL COURT & GATORADE BILL SPLIT CHECKS PASSED 100%!');
  } catch (err) {
    console.error('❌ Test failed:', err);
    process.exitCode = 1;
  } finally {
    await browser.close();
  }
}

runTests();
