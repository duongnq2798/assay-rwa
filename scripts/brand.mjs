// Renders the social card and the brand sheet from scripts/brand.html.
import { chromium } from "playwright";
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1700, height: 1700 }, deviceScaleFactor: 1 });
await page.goto(pathToFileURL(resolve("scripts/brand.html")).href, { waitUntil: "networkidle" });
await page.waitForTimeout(800);
await page.locator("#og").screenshot({ path: "src/app/opengraph-image.png" });
await page.locator("#og").screenshot({ path: "docs/brand/social-card.png" });
await page.locator("#sheet").screenshot({ path: "docs/brand/brand-sheet.png" });
await browser.close();
console.log("brand rendered");
