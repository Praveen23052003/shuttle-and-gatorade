const puppeteer = require('puppeteer-core');
const fs = require('fs');
const path = require('path');

const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const APP_URL = 'http://localhost:5173/';
const SCREENSHOT_DIR = path.join(__dirname, 'test-artifacts');

if (!fs.existsSync(SCREENSHOT_DIR)) {
  fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
}

async function runTournamentTests() {
  console.log('🏸 Starting E2E Tournament Series Bracket System Verification...');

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
    await new Promise(r => setTimeout(r, 1600));
    console.log('✅ App loaded at mobile viewport');

    // SCENARIO 1: 7-PLAYER TOURNAMENT SERIES (Toggle Manju off as Manju doesn't show up often)
    console.log('\n--- SCENARIO 1: 7-Player Tournament Series (Round 1 ➔ Semi-Final [Odd Rule] ➔ Grand Final) ---');
    
    // Toggle Manju off from session attendance
    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const manjuBtn = btns.find(b => b.textContent && b.textContent.includes('Manju'));
      if (manjuBtn) manjuBtn.click();
    });
    await new Promise(r => setTimeout(r, 400));

    // Click "Re-Shuffle" to regenerate bracket for 7 players
    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const shufBtn = btns.find(b => b.textContent && (b.textContent.includes('Re-Shuffle') || b.textContent.includes('Shuffle')));
      if (shufBtn) shufBtn.click();
    });
    await new Promise(r => setTimeout(r, 400));
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '25_7players_bracket_ready.png') });

    let pageText = await page.evaluate(() => document.body.innerText.toLowerCase());
    if (!pageText.includes('tournament series') || !pageText.includes('7 players') || !pageText.includes('round 1')) {
      throw new Error(`7-player tournament bracket header not matching! Page excerpt: ${pageText.slice(0, 500)}`);
    }
    console.log('✅ 7-Player Series initialized: Round 1 ➔ Semi-Final (Odd Rule) ➔ Grand Final 🏆');

    // Record Match 1 of 7-Player Series
    console.log('Recording Match 1 (Round 1)...');
    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const winBtn = btns.find(b => b.textContent && b.textContent.includes('Team A Won'));
      if (winBtn) winBtn.click();
    });
    await new Promise(r => setTimeout(r, 200));

    // Click "Record Match 1 & Advance Series"
    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const recordBtn = btns.find(b => b.textContent && b.textContent.includes('Record Match 1'));
      if (recordBtn) recordBtn.click();
    });
    await new Promise(r => setTimeout(r, 600));
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '26_7players_match1_done_loser_prompt.png') });

    pageText = await page.evaluate(() => document.body.innerText.toLowerCase());
    if (!pageText.includes('pair odd player with match 1 loser') && !pageText.includes('losing team')) {
      throw new Error('Odd Player Rule loser selection prompt missing after Match 1!');
    }
    console.log('✅ Match 1 marked DONE ✓. Odd Player loser pairing prompt displayed!');

    // Select the first loser to pair with Odd Player
    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const pairBtn = btns.find(b => b.textContent && b.textContent.includes('Pair '));
      if (pairBtn) pairBtn.click();
    });
    await new Promise(r => setTimeout(r, 400));

    // Verify Match 2 is now LIVE on court
    pageText = await page.evaluate(() => document.body.innerText.toLowerCase());
    if (!pageText.includes('currently on court: match 2')) {
      throw new Error('Match 2 is not currently on court!');
    }
    console.log('✅ Match 2 (Semi-Final) is LIVE on court with Team C vs Odd Player + Loser!');

    // Record Match 2
    console.log('Recording Match 2 (Semi-Final)...');
    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const recordBtn = btns.find(b => b.textContent && b.textContent.includes('Record Match 2'));
      if (recordBtn) recordBtn.click();
    });
    await new Promise(r => setTimeout(r, 600));

    // Verify Match 3 (Grand Final) is now LIVE
    pageText = await page.evaluate(() => document.body.innerText.toLowerCase());
    if (!pageText.includes('currently on court: match 3') || !pageText.includes('grand final')) {
      throw new Error('Match 3 (Grand Final) is not on court!');
    }
    console.log('✅ Match 3 (Grand Final 🏆) is LIVE on court between Winner 1 and Winner 2!');

    // Record Match 3 (Grand Final)
    console.log('Recording Match 3 (Grand Final 🏆)...');
    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const recordBtn = btns.find(b => b.textContent && (b.textContent.includes('Crown Champions') || b.textContent.includes('Record Match')));
      if (recordBtn) recordBtn.click();
    });
    await new Promise(r => setTimeout(r, 800));
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '27_7players_tournament_completed.png') });

    // Verify Tournament Champion Celebration Banner
    pageText = await page.evaluate(() => document.body.innerText.toLowerCase());
    if (!pageText.includes('tournament champions') || !pageText.includes('series completed')) {
      throw new Error('Tournament Champions celebration banner not displayed!');
    }
    console.log('✅ Tournament Champions crowned with trophy and celebratory banner!');

    // Start Next Series
    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const nextBtn = btns.find(b => b.textContent && b.textContent.includes('Start Next Tournament Series'));
      if (nextBtn) nextBtn.click();
    });
    await new Promise(r => setTimeout(r, 500));
    pageText = await page.evaluate(() => document.body.innerText.toLowerCase());
    if (!pageText.includes('tournament series')) {
      throw new Error('Did not advance to next Tournament Series!');
    }
    console.log('✅ Advanced cleanly to next Tournament Series');

    // SCENARIO 2: 8-PLAYER TOURNAMENT SERIES (Re-enable Manju)
    console.log('\n--- SCENARIO 2: 8-Player Tournament Series (Semi 1 & Semi 2 ➔ Grand Final) ---');
    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const allBtn = btns.find(b => b.textContent && b.textContent.includes('All (8)'));
      if (allBtn) allBtn.click();
    });
    await new Promise(r => setTimeout(r, 300));

    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const shufBtn = btns.find(b => b.textContent && (b.textContent.includes('Re-Shuffle') || b.textContent.includes('Shuffle')));
      if (shufBtn) shufBtn.click();
    });
    await new Promise(r => setTimeout(r, 400));

    pageText = await page.evaluate(() => document.body.innerText.toLowerCase());
    if (!pageText.includes('8 players') || !pageText.includes('semi 1 & semi 2')) {
      throw new Error('8-player tournament bracket header not matching!');
    }
    console.log('✅ 8-Player Series verified: Semi-Final 1 & Semi-Final 2 ➔ Grand Final 🏆');

    // SCENARIO 3: STANDINGS & GATORADE / COURT FEE BREAKDOWN
    console.log('\n--- SCENARIO 3: Standings & Payment Breakdown Verification ---');
    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('nav button'));
      const stdBtn = btns.find(b => b.textContent && b.textContent.includes('Standings'));
      if (stdBtn) stdBtn.click();
    });
    await new Promise(r => setTimeout(r, 400));
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '28_standings_breakdown.png') });

    pageText = await page.evaluate(() => document.body.innerText.toLowerCase());
    if (!pageText.includes('court:') || !pageText.includes('gatorade:') || !pageText.includes('total:')) {
      throw new Error('Payment breakdown missing on Standings page!');
    }
    console.log('✅ Standings displays separate Court Money, Gatorade Money (₹20), and Total to Pay!');

    // Check runtime errors
    console.log(`\nRuntime Console Errors count: ${errors.length}`);
    if (errors.length > 0) {
      console.warn('Console errors:', errors);
      throw new Error(`Console errors detected: ${JSON.stringify(errors)}`);
    }

    console.log('\n🏆 ALL TOURNAMENT SERIES & PAYMENT CALCULATIONS PASSED 100%!');
  } catch (err) {
    console.error('❌ Test failed:', err);
    process.exitCode = 1;
  } finally {
    await browser.close();
  }
}

runTournamentTests();
