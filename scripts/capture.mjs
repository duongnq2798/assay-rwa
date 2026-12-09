// Captures README screenshots from the deployed app with Playwright.
// Usage: node scripts/capture.mjs [baseUrl]
import { chromium } from "playwright";
import { mkdir } from "node:fs/promises";

const base = process.argv[2] ?? "https://assay-rwa.vercel.app";
await mkdir("docs/screenshots", { recursive: true });
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1.5 });

async function shot(name, fn) {
  await fn();
  await page.waitForTimeout(1200);
  await page.screenshot({ path: `docs/screenshots/${name}.png` });
  console.log("saved", name);
}

await shot("01-home", () => page.goto(base, { waitUntil: "networkidle" }));
await shot("02-scanner", async () => {
  await page.locator("#scanner").scrollIntoViewIfNeeded();
  await page.evaluate(() => window.scrollTo(0, document.querySelector("#scanner").offsetTop - 60));
});
await shot("03-issuers", async () => {
  await page.evaluate(() => window.scrollTo(0, document.querySelector("#issuers").offsetTop - 60));
});
await shot("04-gold-assay", () => page.goto(`${base}/asset/gold`, { waitUntil: "networkidle" }));
await shot("05-gold-picker", async () => {
  await page.evaluate(() => window.scrollTo(0, 560));
  await page.getByRole("button", { name: "$250K" }).click();
});
await shot("06-gold-history", async () => {
  const h = page.getByRole("heading", { name: "Does the gap persist?" });
  await page.evaluate((y) => window.scrollTo(0, y), (await h.boundingBox()).y + (await page.evaluate(() => window.scrollY)) - 90);
});
await shot("07-tesla-ledger", async () => {
  await page.goto(`${base}/asset/tesla`, { waitUntil: "networkidle" });
  const h = page.getByRole("heading", { name: "The ledger" });
  await page.evaluate((y) => window.scrollTo(0, y), (await h.boundingBox()).y - 90);
});
await shot("08-receipts", async () => {
  await page.goto(`${base}/asset/nvidia`, { waitUntil: "networkidle" });
  await page.locator("#receipts summary").click();
  await page.locator("#receipts").scrollIntoViewIfNeeded();
  await page.evaluate(() => window.scrollBy(0, 220));
});

await shot("11-nvidia-assay", async () => {
  await page.goto(`${base}/asset/nvidia`, { waitUntil: "networkidle" });
});
await shot("12-method", async () => {
  await page.goto(`${base}/method`, { waitUntil: "networkidle" });
});

const mobile = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
await mobile.goto(`${base}/asset/nvidia`, { waitUntil: "networkidle" });
await mobile.waitForTimeout(1200);
await mobile.screenshot({ path: "docs/screenshots/09-mobile.png" });
console.log("saved 09-mobile");
await browser.close();
