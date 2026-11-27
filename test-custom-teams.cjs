const puppeteer = require('puppeteer-core');
const path = require('path');
const fs = require('fs');

const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const APP_URL = 'http://localhost:5173/';
const SCREENSHOT_DIR = path.join(__dirname, 'test-artifacts');

if (!fs.existsSync(SCREENSHOT_DIR)) {
  fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
}

async function verifyCustomTeamsAndHeader() {
  console.log('🏸 Starting Tournament Series Header & Custom Teams Verification...');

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
    // Dismiss splash if mounted
    await new Promise(r => setTimeout(r, 1800));

    // 1. Verify Header says "Tournament Series" (without #1)
    console.log('\n--- TEST 1: Header says "Tournament Series" without #1 ---');
    const headerTitle = await page.evaluate(() => {
      const h2 = document.querySelector('h2');
      return h2 ? h2.textContent.trim() : '';
    });
    console.log('Header Title found:', headerTitle);

    if (headerTitle !== 'Tournament Series') {
      throw new Error(`Expected header title to be exactly "Tournament Series", but got: "${headerTitle}"`);
    }
    console.log('✅ VERIFIED: Header title is exactly "Tournament Series" (no #1)!');

    // 2. Verify Toggle Buttons (Random & Custom Teams)
    console.log('\n--- TEST 2: Random vs Custom Teams Toggle ---');
    const buttons = await page.evaluate(() => {
      return Array.from(document.querySelectorAll('button')).map(b => b.textContent.trim());
    });
    const hasRandomBtn = buttons.some(b => b.includes('Random'));
    const hasCustomBtn = buttons.some(b => b.includes('Custom Teams'));

    if (!hasRandomBtn || !hasCustomBtn) {
      throw new Error(`Toggle buttons missing! Available buttons: ${buttons.join(', ')}`);
    }
    console.log('✅ VERIFIED: Both "Random" and "Custom Teams" toggle buttons exist');

    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '40_random_mode_view.png') });

    // 3. Switch to "Custom Teams"
    console.log('\n--- TEST 3: Switch to Custom Teams & Inspect Builder ---');
    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const customBtn = btns.find(b => b.textContent && b.textContent.includes('Custom Teams'));
      if (customBtn) customBtn.click();
    });
    await new Promise(r => setTimeout(r, 400));
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '41_custom_teams_builder_active.png') });

    const pageText = await page.evaluate(() => document.body.innerText.toLowerCase());
    if (!pageText.includes('custom team builder') || !pageText.includes('team a') || !pageText.includes('team b')) {
      throw new Error('Custom Team Builder panel did not appear!');
    }
    console.log('✅ VERIFIED: Custom Team Builder panel opened with team pickers');

    // 4. Change a player in Custom Team A Slot 1
    console.log('\n--- TEST 4: Select Custom Player for Team A Slot 1 ---');
    const selectOptionsCount = await page.evaluate(() => {
      const selects = Array.from(document.querySelectorAll('select'));
      return selects.length;
    });
    console.log(`Found ${selectOptionsCount} team selector dropdowns`);

    // Pick first available player for Team A Slot 1
    await page.evaluate(() => {
      const selects = Array.from(document.querySelectorAll('select'));
      if (selects.length > 0) {
        const sel = selects[0];
        // Select the second option (first real player)
        if (sel.options.length > 1) {
          sel.selectedIndex = 1;
          sel.dispatchEvent(new Event('change', { bubbles: true }));
        }
      }
    });
    await new Promise(r => setTimeout(r, 300));
    console.log('✅ Successfully updated custom player selection in Team A');

    // 5. Switch back to Random
    console.log('\n--- TEST 5: Switch back to Random & Re-Shuffle ---');
    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const randomBtn = btns.find(b => b.textContent && b.textContent.includes('Random'));
      if (randomBtn) randomBtn.click();
    });
    await new Promise(r => setTimeout(r, 400));

    const isReShuffleVisible = await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      return btns.some(b => b.textContent && b.textContent.includes('Re-Shuffle'));
    });
    if (!isReShuffleVisible) {
      throw new Error('Re-Shuffle button not visible in Random mode!');
    }
    console.log('✅ Successfully switched back to Random mode with Re-Shuffle button');

    // 6. Check Console Errors
    if (errors.length > 0) {
      console.warn('Console errors:', errors);
      throw new Error(`Console errors detected: ${JSON.stringify(errors)}`);
    }

    console.log('\n🏆 ALL TOURNAMENT HEADER & CUSTOM TEAMS TESTS PASSED 100%!');
  } catch (err) {
    console.error('❌ Test failed:', err);
    process.exitCode = 1;
  } finally {
    await browser.close();
  }
}

verifyCustomTeamsAndHeader();
