import { chromium } from 'playwright';

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('http://localhost:5173/');
  // Wait a bit for echarts/rendering
  await page.waitForTimeout(3000);
  await page.screenshot({ path: 'screenshot.png' });
  await browser.close();
})();
