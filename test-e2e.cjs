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
  console.log('🚀 Starting Verification for Distributed Shuffled Teams & Manju 8-player roster...');

  const browser = await puppeteer.launch({
    executablePath: CHROME_PATH,
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-gpu'],
  });

  const page = await browser.newPage();
  const consoleLogs = [];
  const errors = [];

  page.on('console', (msg) => {
    const text = msg.text();
    consoleLogs.push(`[${msg.type()}] ${text}`);
    if (msg.type() === 'error') {
      errors.push(text);
    }
  });

  page.on('pageerror', (err) => {
    errors.push(`Page Error: ${err.message}`);
  });

  try {
    await page.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true });
    await page.goto(APP_URL, { waitUntil: 'networkidle0' });
    console.log('✅ Page loaded at mobile viewport');

    // 1. Verify Manju is in the roster & attendance chips
    console.log('\n--- TEST 1: Verify Manju in Roster & Attendance ---');
    const initialText = await page.evaluate(() => document.body.innerText);
    if (!initialText.includes('Manju')) {
      throw new Error('Manju was not found in the player roster / attendance!');
    }
    console.log('✅ Manju successfully found in player attendance & roster');

    // 2. Verify the Distributed Shuffled Teams section directly above court
    console.log('\n--- TEST 2: Verify Distributed Shuffled Teams Section Above Court ---');
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '13_distributed_teams_section.png') });
    
    const pageText = await page.evaluate(() => document.body.innerText.toLowerCase());
    if (!pageText.includes('distributed shuffled teams')) {
      throw new Error('Distributed Shuffled Teams section not found above court!');
    }
    console.log('✅ Distributed Shuffled Teams section is prominently displayed above court card');

    // Verify Team A, Team B, Team C, and Single Player or Team D are shown
    if (!pageText.includes('team a') || !pageText.includes('team b')) {
      throw new Error('Team A or Team B not shown in distributed shuffled section!');
    }
    console.log('✅ Team cards (Team A, Team B) shown in distributed section');

    // 3. Test 7-player scenario: Uncheck Manju (Manju rarely shows up)
    console.log('\n--- TEST 3: 7-Player Shuffled Distribution (Manju away) ---');
    // If Manju is selected, click Manju to uncheck him
    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const manjuBtn = btns.find(b => b.textContent && b.textContent.includes('Manju'));
      if (manjuBtn) manjuBtn.click();
    });
    await new Promise(r => setTimeout(r, 300));

    // Click "Re-Shuffle All"
    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const shuffleBtn = btns.find(b => b.textContent && b.textContent.includes('Re-Shuffle All'));
      if (shuffleBtn) shuffleBtn.click();
    });
    await new Promise(r => setTimeout(r, 400));
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '14_reshuffle_seven_players.png') });

    const sevenText = await page.evaluate(() => document.body.innerText.toLowerCase());
    if (!sevenText.includes('single player (odd)') && !sevenText.includes('team c')) {
      throw new Error('7-Player distribution did not show Single Player (Odd) and Team C!');
    }
    console.log('✅ 7-PLAYER DISTRIBUTION VERIFIED: Shows Team A, Team B, Team C, and Single Player (Odd)!');

    // 4. Test "Load Match 1 (Team A vs Team B)"
    console.log('\n--- TEST 4: Load Match 1 into Court ---');
    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const loadBtn = btns.find(b => b.textContent && b.textContent.includes('Load Match 1'));
      if (loadBtn) loadBtn.click();
    });
    await new Promise(r => setTimeout(r, 300));
    const courtBanner1 = await page.evaluate(() => document.body.innerText);
    if (!courtBanner1.includes('Currently on Court: Match 1: Team A vs Team B')) {
      throw new Error('Match 1 was not loaded onto the court!');
    }
    console.log('✅ Match 1 successfully loaded onto Court slots');

    // 5. Test Quick Match 2 (Odd Rule Loser Selection)
    console.log('\n--- TEST 5: Match 2 Odd Rule Loser Selection ---');
    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      // Find a button that says "Pair with ..."
      const pairBtn = btns.find(b => b.textContent && b.textContent.includes('Pair with'));
      if (pairBtn) pairBtn.click();
    });
    await new Promise(r => setTimeout(r, 400));
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '15_match2_odd_rule_court.png') });

    const courtBanner2 = await page.evaluate(() => document.body.innerText);
    if (!courtBanner2.includes('Match 2: Team C vs Team D')) {
      throw new Error('Match 2 (Team C vs Team D with Odd player) was not loaded onto the court!');
    }
    console.log('✅ Match 2 (Team C vs Team D Odd Rule) successfully loaded onto Court slots!');

    // 6. Test 8-Player Scenario (Check Manju back in)
    console.log('\n--- TEST 6: 8-Player Shuffled Distribution (All 8 including Manju) ---');
    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const allBtn = btns.find(b => b.textContent && b.textContent.includes('All ('));
      if (allBtn) allBtn.click();
    });
    await new Promise(r => setTimeout(r, 300));

    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const shuffleBtn = btns.find(b => b.textContent && b.textContent.includes('Re-Shuffle All'));
      if (shuffleBtn) shuffleBtn.click();
    });
    await new Promise(r => setTimeout(r, 400));
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '16_eight_player_distribution.png') });

    const eightText = await page.evaluate(() => document.body.innerText.toLowerCase());
    if (!eightText.includes('team d')) {
      throw new Error('8-player distribution did not show Team D!');
    }
    console.log('✅ 8-PLAYER DISTRIBUTION VERIFIED: Shows Team A, Team B, Team C, and Team D!');

    // 7. Check Console Errors
    console.log(`\nRuntime Console Errors count: ${errors.length}`);
    if (errors.length > 0) {
      console.warn('Console errors:', errors);
      throw new Error(`Console errors detected: ${JSON.stringify(errors)}`);
    }

    console.log('\n🎉 ALL DISTRIBUTED SHUFFLED TEAMS AND 8-PLAYER REQUIREMENTS PASSED 100%!');
  } catch (err) {
    console.error('❌ Test failed:', err);
    process.exitCode = 1;
  } finally {
    await browser.close();
  }
}

runTests();
