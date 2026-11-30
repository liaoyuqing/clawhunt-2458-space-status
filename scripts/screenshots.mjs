// 生成交付截图：彩色楼层视图、悬停 Tooltip、空置单元抽屉、灰度楼层视图、灰度抽屉。
// 用法：node scripts/build-shots.mjs && node scripts/screenshots.mjs
// 依赖：playwright-core（本地未安装时用 npx -y playwright-core 或 temp 目录安装），浏览器用 ms-playwright 缓存里的 chromium。
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import os from 'node:os';
import { existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import path from 'node:path';

const require = createRequire(import.meta.url);

/**
 * playwright-core 允许两种装法：
 *   1) 作为 devDependencies 装进本工程（npm install 后直接可用）；
 *   2) 完全没装时退到 `npx -y playwright-core`：脚本自己把它装到系统临时目录再加载。
 * 第二种是为了让“照着 README 敲命令”的人不必先改 package.json 也能生成截图。
 */
let playwrightCore = null;
try {
  playwrightCore = require('playwright-core');
} catch (err) {
  const cacheRoot = path.resolve(os.tmpdir(), 'clawhunt-2458-playwright-core');
  const installed = path.join(cacheRoot, 'node_modules', 'playwright-core');
  if (!existsSync(installed)) {
    console.log('[shots] playwright-core 未安装，改用 npx 临时安装到', cacheRoot);
    execFileSync('npx', ['-y', '--prefix', cacheRoot, 'playwright-core', '--version'], { stdio: 'ignore', shell: true });
  }
  playwrightCore = require(installed);
}
const { chromium } = playwrightCore;

const root = process.cwd();
const outDir = path.resolve(root, '..', 'docs', 'screenshots');
mkdirSync(outDir, { recursive: true });
mkdirSync(path.resolve(root, '..', 'docs', 'checks'), { recursive: true });
const indexUrl = pathToFileURL(path.resolve(root, 'dist-standalone', 'index.html')).href;

// 浏览器探测顺序：PLAYWRIGHT_CHROME_PATH（可选覆盖）→ playwright 自带 chromium → 本机 Chrome/Edge 常见安装位置。
// 三者都没有时按 playwright 的报错提示补装；脚本不随仓库分发浏览器二进制。
function findBrowser() {
  if (process.env.PLAYWRIGHT_CHROME_PATH) return process.env.PLAYWRIGHT_CHROME_PATH;
  const home = process.env.LOCALAPPDATA || path.join(process.env.USERPROFILE || '', 'AppData', 'Local');
  const roots = [
    path.join(home, 'ms-playwright'),
    process.env.PLAYWRIGHT_BROWSERS_PATH || ''
  ].filter(Boolean);
  const cands = [];
  for (const root of roots) {
    let dirs = [];
    try { dirs = readdirSync(root).filter((d) => d.startsWith('chromium-')); } catch { dirs = []; }
    dirs.sort().reverse();
    for (const d of dirs) {
      cands.push(path.join(root, d, 'chrome-win64', 'chrome.exe'));
      cands.push(path.join(root, d, 'chrome-win', 'chrome.exe'));
      cands.push(path.join(root, d, 'chrome-linux', 'chrome'));
    }
  }
  for (const p of [
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe'
  ]) cands.push(p);
  return cands.find((p) => { try { return statSync(p).isFile(); } catch { return false; } }) || null;
}

const execPath = findBrowser();
const browser = await chromium.launch({
  executablePath: execPath || undefined,
  args: ['--allow-file-access-from-files']
});
const checks = [];

function record(ac, item, expected, actual, evidence) {
  checks.push({ ac, item, expected, actual, evidence });
}

try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 1 });
  await page.goto(indexUrl);
  await page.waitForSelector('[data-testid="floor-canvas"]');
  await page.waitForTimeout(300);

  // 1) 彩色楼层视图
  await page.screenshot({ path: path.join(outDir, '01-floor-color.png'), fullPage: true });

  const statuses = await page.$$eval('[data-unit-id]', (els) => els.map((e) => e.getAttribute('data-status')));
  const uniq = [...new Set(statuses)];
  record('AC1', '彩色楼层视图中出现的单元主状态', 'rented, upcoming, reserved, vacant, unavailable 共 5 类（含 4 种租状态）', uniq.sort().join(','), 'docs/screenshots/01-floor-color.png');
  const expiring = await page.$$eval('[data-expiring="true"]', (els) => els.length);
  record('AC1', '30 天内到期斜纹单元数量（属性计数）', '> 0', String(expiring), 'docs/screenshots/01-floor-color.png');
  const corners = await page.$$eval('[data-testid="corner-marker"]', (els) => els.length);
  record('AC1', '待起租角标数量', '> 0', String(corners), 'docs/screenshots/01-floor-color.png');
  const legendRows = await page.$$eval('[data-legend-status]', (els) => els.map((e) => e.getAttribute('data-legend-status')).join(','));
  record('AC1', '图例条目', 'rented,upcoming,reserved,vacant,unavailable,expiring,corner', legendRows, 'docs/screenshots/01-floor-color.png');
  const legendBox = await page.locator('[data-testid="floor-legend"]').boundingBox();
  const floorBox = await page.locator('[data-testid="floor-canvas"]').boundingBox();
  const inCorner = legendBox && floorBox && Math.abs(legendBox.x + legendBox.width - (floorBox.x + floorBox.width)) < 30 && legendBox.y - floorBox.y < 30;
  record('AC1', '图例位于楼层平面右上角（像素距离）', 'true', String(inCorner), 'docs/screenshots/01-floor-color.png');

  // 2) 悬停 Tooltip（他人预留单元）
  await page.hover('[data-testid="unit-A7-10"]');
  await page.waitForSelector('[data-testid="unit-tooltip"]');
  // 截取窗口底部（含 Tooltip 与图例），避免遮挡顶部汇总卡片
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await page.waitForTimeout(150);
  await page.screenshot({ path: path.join(outDir, '02-tooltip-reserved-by-other.png'), fullPage: false });
  const tipText = await page.textContent('[data-testid="unit-tooltip"]');
  record('AC3', '他人预留 Tooltip 文本（含单元号/类型/工位数/状态）', '含 A7-10、独立办公室、工位数、他人预留；不含企业名', tipText.replace(/\s+/g, ' ').trim(), 'docs/screenshots/02-tooltip-reserved-by-other.png');

  // 3) 空置单元抽屉（预留表单 + 报价按钮）
  await page.click('[data-testid="unit-A7-05"]');
  await page.waitForSelector('[data-testid="quote-button"]');
  await page.waitForTimeout(300);
  await page.screenshot({ path: path.join(outDir, '03-drawer-vacant-unit.png'), fullPage: false });
  const drawerTitle = await page.textContent('.t-drawer__header');
  record('AC', '空置单元抽屉标题', '含 A7-05', drawerTitle.trim(), 'docs/screenshots/03-drawer-vacant-unit.png');
  const quoteUrlShown = await page.textContent('[data-testid="quote-url"]');
  record('AC4', '抽屉中显示的报价跳转 URL', '含 unitId=flr-a7-a7-05', quoteUrlShown.trim(), 'docs/screenshots/03-drawer-vacant-unit.png');
  await page.click('.t-drawer__close-btn').catch(() => {});
  await page.waitForTimeout(400);

  // 4) 灰度（关闭颜色）— 由页面顶部「灰度自查」按钮触发，应用 grayscale(1)
  await page.click('text=灰度自查（关闭颜色）');
  await page.waitForSelector('[data-grayscale="true"]');
  await page.waitForTimeout(300);
  await page.screenshot({ path: path.join(outDir, '04-floor-grayscale.png'), fullPage: true });
  const grayFlag = await page.getAttribute('[data-testid="space-status-page"]', 'data-grayscale');
  record('AC2', '灰度模式开关状态', 'true', grayFlag, 'docs/screenshots/04-floor-grayscale.png');
  const labeled = await page.$$eval('[data-unit-id]', (els) =>
    els.filter((e) => /■|◐|◆|○|▨/.test(e.textContent) && /已租|待起租|预留|空置|不可租/.test(e.textContent)).length
  );
  record('AC2', '灰度下同时含图案符号与文字标签的单元数', '等于单元总数', String(labeled), 'docs/screenshots/04-floor-grayscale.png');
  const totalUnits = await page.$$eval('[data-unit-id]', (els) => els.length);
  record('AC2', '楼层单元总数', String(totalUnits), String(totalUnits), 'docs/screenshots/04-floor-grayscale.png');

  // 5) 灰度下的抽屉
  await page.click('[data-testid="unit-A7-05"]');
  await page.waitForSelector('[data-testid="quote-button"]');
  await page.waitForTimeout(300);
  await page.screenshot({ path: path.join(outDir, '05-drawer-grayscale.png'), fullPage: false });

  // 6) 报价编辑页演示壳：读取 URL 中的 unitId
  const quoteUrl = new URL(pathToFileURL(path.resolve(root, 'dist-standalone', 'quote.html')).href);
  quoteUrl.search = '?unitId=flr-a7-a7-05&floorId=flr-a7&date=2026-11-30';
  await page.goto(quoteUrl.href);
  await page.waitForSelector('[data-testid="quote-demo"]');
  await page.screenshot({ path: path.join(outDir, '06-quote-page-prefilled.png') });
  const quoteText = await page.textContent('[data-testid="quote-demo"]');
  record('AC4', '报价编辑页读取到的预选单元', 'flr-a7-a7-05', /flr-a7-a7-05/.test(quoteText) ? 'flr-a7-a7-05' : quoteText.trim(), 'docs/screenshots/06-quote-page-prefilled.png');

  await page.close();
} finally {
  await browser.close();
}

const lines = ['| AC | 状态项 | 期望值 | 实测值 | 证据文件 |', '| --- | --- | --- | --- | --- |'];
for (const c of checks) lines.push(`| ${c.ac} | ${c.item} | ${c.expected} | ${c.actual} | ${c.evidence} |`);
writeFileSync(path.resolve(root, '..', 'docs', 'checks', 'ac-states.log'), lines.join('\n') + '\n', 'utf8');
console.log(lines.join('\n'));