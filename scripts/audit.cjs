const { chromium } = require('playwright');
const fs = require('fs');

const base = 'http://localhost:3000/';
const pause = ms => new Promise(resolve => setTimeout(resolve, ms));
function assert(condition, message) {
  if (!condition) throw new Error(message);
}

(async () => {
  // PDF-role mapping, direct links, and the two separate open/download actions.
  for (const [file, role, portfolio] of [['resume-frontend.pdf', 'Frontend', 'frontend.html'], ['resume-fullstack.pdf', 'Fullstack', 'fullstack.html']]) {
    assert(fs.existsSync(file), `Missing ${file}`);
    const html = fs.readFileSync('index.html', 'utf8');
    assert(html.includes(`href="${portfolio}">Открыть ${role}-портфолио`) && html.includes(`href="${file}" download="Kirill-Karikov-${role}.pdf">Скачать ${role} PDF`), `Incorrect ${role} portfolio/download actions on home`);
  }

  const browser = await chromium.launch({ executablePath: '/usr/bin/chromium', args: ['--no-sandbox'] });
  const page = await browser.newPage({ viewport: { width: 390, height: 900 } });
  const pages = ['index', 'frontend', 'fullstack', 'case-themost', 'case-jumpster', 'case-rocketcrawler'];
  for (const name of pages) {
    await page.goto(base + name + '.html');
    await page.addScriptTag({ path: require.resolve('axe-core/axe.min.js') });
    for (const theme of ['light', 'dark']) {
      await page.evaluate(t => document.documentElement.dataset.theme = t, theme);
      await page.waitForTimeout(150);
      const issues = await page.evaluate(async () => {
        const result = await axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21aa'] } });
        return result.violations.map(v => ({ id: v.id, impact: v.impact, targets: v.nodes.map(n => n.target).slice(0, 6) }));
      });
      assert(!issues.length, `${name}/${theme}: ${JSON.stringify(issues)}`);
    }
    for (const width of [320, 390, 768, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      assert(!(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)), `${name} overflows at ${width}px`);
    }
  }

  // The main page keeps the same three neutral cases without a redundant role filter.
  await page.goto(base);
  assert(await page.locator('.landing-case-grid a').count() === 3, 'Primary case cards missing');
  assert(await page.locator('.role-filter').count() === 0, 'Redundant role filter is still visible');

  // The simulator applies each operation ID once, including a retry after a lost response.
  await page.goto(base + 'case-themost.html#demo');
  const demo = page.locator('[data-idempotency-demo]');
  const balance = demo.locator('[data-balance]');
  await demo.locator('[data-demo-add]').click(); await pause(750);
  assert((await balance.textContent()).includes('600'), 'New demo event did not add balance');
  await demo.locator('[data-demo-repeat]').click(); await pause(750);
  assert((await balance.textContent()).includes('600'), 'Repeated event changed balance');
  await demo.locator('[data-demo-delay]').click(); await pause(1300);
  assert((await demo.getAttribute('data-state')) === 'unknown', 'Delayed response did not enter unknown state');
  assert((await balance.textContent()).includes('600'), 'Unconfirmed delayed operation changed the displayed balance');
  assert(await demo.locator('[data-demo-add]').isDisabled(), 'A new operation should wait until the unknown result is resolved');
  await demo.locator('[data-demo-repeat]').click(); await pause(750);
  assert((await balance.textContent()).includes('700'), 'Retry after timeout changed balance twice');
  await demo.locator('[data-demo-reset]').click();
  assert((await balance.textContent()).includes('500') && await demo.getAttribute('data-state') === 'idle', 'Reset did not restore initial state');

  // Core case and resume content stays available without JavaScript.
  const noJs = await browser.newPage({ javaScriptEnabled: false });
  await noJs.goto(base);
  assert(await noJs.locator('.landing-case-grid a').count() === 3, 'Primary cases missing without JavaScript');
  assert(await noJs.locator('#resumes a[href$=".pdf"]').count() === 4, 'Resume actions missing without JavaScript');
  await noJs.close();
  await browser.close();
  console.log('Accessibility, PDF mapping, neutral case list, simulator, no-JS, themes, and responsive checks passed.');
})().catch(error => {
  console.error(error);
  process.exit(1);
});
