// Checks the deployed pages for horizontal page overflow at the widths in DESIGN.md.
import { chromium } from "playwright";
const base = process.argv[2] ?? "https://assay-rwa.vercel.app";
const widths = [1440, 1280, 1024, 768, 390, 360];
const paths = ["/", "/asset/gold", "/asset/nvidia", "/method"];
const browser = await chromium.launch();
let failures = 0;
for (const w of widths) {
  const page = await browser.newPage({ viewport: { width: w, height: 900 } });
  for (const p of paths) {
    await page.goto(base + p, { waitUntil: "networkidle" });
    const r = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }));
    const ok = r.sw <= r.cw + 1;
    if (!ok) failures++;
    console.log(`${ok ? "ok  " : "FAIL"} ${w}px ${p} scrollWidth=${r.sw} clientWidth=${r.cw}`);
  }
  if (w === 360) await page.screenshot({ path: "docs/screenshots/10-mobile-360.png", fullPage: false });
  await page.close();
}
await browser.close();
process.exit(failures ? 1 : 0);
