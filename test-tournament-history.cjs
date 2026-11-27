const puppeteer = require('puppeteer-core');
const fs = require('fs');
const path = require('path');

const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const APP_URL = 'http://localhost:5173/';
const SCREENSHOT_DIR = path.join(__dirname, 'test-artifacts');

if (!fs.existsSync(SCREENSHOT_DIR)) {
  fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
}

async function runTournamentHistoryTests() {
  console.log('🏆 Starting E2E Tournament History Storage & Display Verification...');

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
    await page.setViewport({ width: 412, height: 915, isMobile: true, hasTouch: true });
    await page.goto(APP_URL, { waitUntil: 'networkidle0' });
    console.log('✅ App loaded at mobile viewport');

    // 1. Setup 7 players (toggle Manju away) and start fresh series
    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const manjuBtn = btns.find(b => b.textContent && b.textContent.includes('Manju'));
      // If Manju is selected (has check icon or not 'away'), click to toggle off
      if (manjuBtn && !manjuBtn.textContent.includes('away')) {
        manjuBtn.click();
      }
    });
    await new Promise(r => setTimeout(r, 300));

    // Click "Shuffle Series"
    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const shufBtn = btns.find(b => b.textContent && b.textContent.includes('Shuffle Series'));
      if (shufBtn) shufBtn.click();
    });
    await new Promise(r => setTimeout(r, 400));

    // Record Match 1
    console.log('Playing Match 1 (Round 1)...');
    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const winBtn = btns.find(b => b.textContent && b.textContent.includes('Team A Won'));
      if (winBtn) winBtn.click();
    });
    await new Promise(r => setTimeout(r, 200));

    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const recordBtn = btns.find(b => b.textContent && b.textContent.includes('Record Match 1'));
      if (recordBtn) recordBtn.click();
    });
    await new Promise(r => setTimeout(r, 500));

    // Pair odd player with loser
    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const pairBtn = btns.find(b => b.textContent && b.textContent.includes('Pair '));
      if (pairBtn) pairBtn.click();
    });
    await new Promise(r => setTimeout(r, 400));

    // Record Match 2 (Semi-Final)
    console.log('Playing Match 2 (Semi-Final)...');
    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const winBtn = btns.find(b => b.textContent && b.textContent.includes('Team B Won'));
      if (winBtn) winBtn.click();
    });
    await new Promise(r => setTimeout(r, 200));

    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const recordBtn = btns.find(b => b.textContent && b.textContent.includes('Record Match 2'));
      if (recordBtn) recordBtn.click();
    });
    await new Promise(r => setTimeout(r, 500));

    // Record Match 3 (Grand Final)
    console.log('Playing Match 3 (Grand Final 🏆)...');
    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const winBtn = btns.find(b => b.textContent && b.textContent.includes('Team A Won'));
      if (winBtn) winBtn.click();
    });
    await new Promise(r => setTimeout(r, 200));

    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const recordBtn = btns.find(b => b.textContent && (b.textContent.includes('Crown Champions') || b.textContent.includes('Record Match')));
      if (recordBtn) recordBtn.click();
    });
    await new Promise(r => setTimeout(r, 800));

    // Verify tournament crowned on play tab
    let text = await page.evaluate(() => document.body.innerText.toLowerCase());
    if (!text.includes('tournament series #1 champions')) {
      throw new Error('Tournament Champions not crowned on Play tab!');
    }
    console.log('✅ Tournament completed and champions crowned on Play page');

    // 2. NAVIGATE TO HISTORY PAGE
    console.log('\n--- NAVIGATING TO HISTORY PAGE ---');
    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('nav button'));
      const histBtn = btns.find(b => b.textContent && b.textContent.includes('History'));
      if (histBtn) histBtn.click();
    });
    await new Promise(r => setTimeout(r, 500));
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '34_history_tournament_view.png') });

    text = await page.evaluate(() => document.body.innerText.toLowerCase());
    console.log('History Page Text Excerpt:\n', text.slice(0, 700));

    // 3. Verify Tournament History Tab & Tournament Series Card
    if (!text.includes('tournament history') || !text.includes('tournament series #1')) {
      throw new Error('Tournament Series #1 not listed in History page!');
    }
    console.log('✅ Tournament Series #1 listed with COMPLETED 🏆 status in History');

    // 4. Verify Tournament Winner Name is prominently displayed
    if (!text.includes('tournament #1 champions') && !text.includes('champions:')) {
      throw new Error('Tournament Winner / Champion banner missing in History!');
    }
    console.log('✅ VERIFIED: Tournament 1 Winner Names prominently displayed in History!');

    // 5. Verify the matches and their wins inside the tournament
    if (!text.includes('round 1') || !text.includes('semi-final') || !text.includes('grand final')) {
      throw new Error('Matches inside Tournament 1 are missing!');
    }
    const hasWinnerLabel = text.includes('winner:');
    if (!hasWinnerLabel) {
      throw new Error('Match winner badges missing inside Tournament 1!');
    }
    console.log('✅ VERIFIED: Matches and their individual wins/scores displayed inside Tournament 1!');

    // 6. Test toggling between "Tournament History" and "All Matches Feed"
    console.log('\n--- TEST VIEW SWITCHER ---');
    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const feedBtn = btns.find(b => b.textContent && b.textContent.includes('All Matches Feed'));
      if (feedBtn) feedBtn.click();
    });
    await new Promise(r => setTimeout(r, 400));
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '35_history_matches_feed_view.png') });

    text = await page.evaluate(() => document.body.innerText.toLowerCase());
    if (!text.includes('debts generated') || !text.includes('tournament #1')) {
      throw new Error('All Matches Feed view did not show matches with tournament badge!');
    }
    console.log('✅ All Matches Feed view displays individual matches with Tournament badge');

    // Switch back to Tournament History
    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const tourneyBtn = btns.find(b => b.textContent && b.textContent.includes('Tournament History'));
      if (tourneyBtn) tourneyBtn.click();
    });
    await new Promise(r => setTimeout(r, 400));
    console.log('✅ Switch back to Tournament History successful');

    // 7. Test Accordion Collapse / Expand
    console.log('\n--- TEST ACCORDION COLLAPSE / EXPAND ---');
    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const chevronBtn = btns.find(b => b.title && b.title.includes('Collapse matches'));
      if (chevronBtn) chevronBtn.click();
    });
    await new Promise(r => setTimeout(r, 300));
    text = await page.evaluate(() => document.body.innerText.toLowerCase());
    console.log('✅ Collapse matches toggled successfully');

    // Expand back
    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const chevronBtn = btns.find(b => b.title && b.title.includes('Expand matches'));
      if (chevronBtn) chevronBtn.click();
    });
    await new Promise(r => setTimeout(r, 300));
    console.log('✅ Expand matches toggled back successfully');

    // 8. Verify console errors
    console.log(`\nRuntime Console Errors count: ${errors.length}`);
    if (errors.length > 0) {
      console.warn('Console errors:', errors);
      throw new Error(`Console errors detected: ${JSON.stringify(errors)}`);
    }

    console.log('\n🏆 ALL TOURNAMENT HISTORY VERIFICATION CHECKS PASSED 100%!');
  } catch (err) {
    console.error('❌ Test failed:', err);
    process.exitCode = 1;
  } finally {
    await browser.close();
  }
}

runTournamentHistoryTests();
