// Records the demo video: real footage of the deployed app driven by Playwright,
// with on-screen captions. Usage: node scripts/demo.mjs [baseUrl]  →  docs/video/raw/*.webm
import { chromium } from "playwright";
import { mkdir, rm } from "node:fs/promises";

const base = process.argv[2] ?? "https://assay-rwa.vercel.app";
const W = 1440;
const H = 900;

// Warm the shared data cache so page loads in the video are fast.
for (const p of ["/", "/asset/gold", "/asset/nvidia", "/asset/tesla", "/api/asset/gold"]) await fetch(base + p).catch(() => {});

await rm("docs/video/raw", { recursive: true, force: true });
await mkdir("docs/video/raw", { recursive: true });
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: W, height: H }, recordVideo: { dir: "docs/video/raw", size: { width: W, height: H } } });
const page = await ctx.newPage();
const wait = (ms) => page.waitForTimeout(ms);

const OVERLAY_CSS = `
#demo-cap{position:fixed;left:48px;bottom:40px;max-width:760px;background:#16140f;color:#f2eee4;padding:16px 22px 18px;z-index:99999;
  font-family:var(--font-sans),system-ui;box-shadow:6px 6px 0 #d9441c;transition:opacity .35s,transform .35s;opacity:0;transform:translateY(8px)}
#demo-cap.on{opacity:1;transform:none}
#demo-cap small{display:block;font-family:var(--font-mono),monospace;font-size:12px;letter-spacing:.14em;text-transform:uppercase;color:#d9441c;margin-bottom:6px}
#demo-cap span{font-size:22px;line-height:1.35}
#demo-card{position:fixed;inset:0;background:#f2eee4;z-index:100000;display:flex;flex-direction:column;justify-content:center;padding:0 120px;transition:opacity .6s}
#demo-card h1{font-family:var(--font-serif),serif;font-weight:400;font-size:112px;line-height:.95;margin:28px 0 0;letter-spacing:-.02em;color:#16140f}
#demo-card h1 em{color:#d9441c}
#demo-card p{font-family:var(--font-mono),monospace;font-size:18px;letter-spacing:.1em;text-transform:uppercase;color:#48443a;margin-top:40px}
#demo-card .lock{display:flex;align-items:center;gap:16px;font-family:var(--font-sans);font-weight:700;font-size:34px;letter-spacing:.28em;color:#16140f}
#demo-cursor{position:fixed;width:18px;height:18px;border-radius:50%;background:rgba(217,68,28,.35);border:2px solid #d9441c;z-index:99998;pointer-events:none;transform:translate(-50%,-50%);transition:left .5s cubic-bezier(.2,.7,.1,1),top .5s cubic-bezier(.2,.7,.1,1)}
`;
const MARK = `<svg width="60" height="60" viewBox="0 0 32 32"><circle cx="16" cy="16" r="12.6" fill="none" stroke="#16140f" stroke-width="3"/><circle cx="16" cy="16" r="1.8" fill="#16140f"/><circle cx="20.6" cy="12.2" r="3.9" fill="#d9441c"/></svg>`;

async function prep() {
  await page.addStyleTag({ content: OVERLAY_CSS });
  await page.evaluate(() => {
    if (!document.getElementById("demo-cursor")) {
      const c = document.createElement("div");
      c.id = "demo-cursor";
      c.style.left = "-40px";
      c.style.top = "-40px";
      document.body.appendChild(c);
    }
  });
}
async function go(path) {
  await page.goto(base + path, { waitUntil: "networkidle" });
  await prep();
}
async function caption(eyebrow, text, ms = 4200) {
  await page.evaluate(
    ([e, t]) => {
      let el = document.getElementById("demo-cap");
      if (!el) {
        el = document.createElement("div");
        el.id = "demo-cap";
        document.body.appendChild(el);
      }
      el.innerHTML = `<small>${e}</small><span>${t}</span>`;
      requestAnimationFrame(() => el.classList.add("on"));
    },
    [eyebrow, text],
  );
  await wait(ms);
}
async function hideCaption() {
  await page.evaluate(() => document.getElementById("demo-cap")?.classList.remove("on"));
  await wait(350);
}
async function card(html, ms) {
  await page.evaluate((h) => {
    const d = document.createElement("div");
    d.id = "demo-card";
    d.innerHTML = h;
    document.body.appendChild(d);
  }, html);
  await wait(ms);
  await page.evaluate(() => {
    const d = document.getElementById("demo-card");
    d.style.opacity = "0";
    setTimeout(() => d.remove(), 650);
  });
  await wait(700);
}
async function scrollTo(y, ms = 1400) {
  await page.evaluate(
    ([target, dur]) =>
      new Promise((res) => {
        const start = window.scrollY;
        const t0 = performance.now();
        const step = (t) => {
          const k = Math.min(1, (t - t0) / dur);
          const e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
          window.scrollTo(0, start + (target - start) * e);
          if (k < 1) requestAnimationFrame(step);
          else res();
        };
        requestAnimationFrame(step);
      }),
    [y, ms],
  );
  await wait(200);
}
async function scrollToEl(selector, offset = 80, ms = 1400) {
  const y = await page.evaluate(([s, o]) => {
    const el = document.querySelector(s);
    return el ? el.getBoundingClientRect().top + window.scrollY - o : window.scrollY;
  }, [selector, offset]);
  await scrollTo(y, ms);
}
async function pointAt(locator) {
  const b = await locator.boundingBox();
  if (!b) return;
  const x = b.x + b.width / 2;
  const y = b.y + b.height / 2;
  await page.evaluate(([x, y]) => {
    const c = document.getElementById("demo-cursor");
    c.style.left = `${x}px`;
    c.style.top = `${y}px`;
  }, [x, y]);
  await page.mouse.move(x, y, { steps: 8 });
  await wait(550);
}
async function click(locator) {
  await pointAt(locator);
  await locator.click();
  await wait(500);
}

// 0:00 — opening
await go("/");
await card(
  `<div class="lock">${MARK}ASSAY</div><h1>Same asset.<br><em>Different price.</em></h1><p>Tokenized asset wrapper intelligence · built on the CoinMarketCap RWA API</p>`,
  5200,
);
await caption("The problem", "Nvidia now trades on-chain as 7+ tokens from different issuers. So do gold, Tesla and the S&amp;P 500. Same asset, different products.", 5200);
await caption("The question", "Which token actually tracks the asset? Which one can I trade size in? Which one has come loose?", 5000);
await hideCaption();

// Scanner
await scrollToEl("#scanner", 70, 1600);
await caption("01 · Dispersion scanner", "The top 100 tokenized assets. Every issuer's wrapper is a dot on one line, placed by its premium to the others. Live CMC data.", 5600);
await scrollTo((await page.evaluate(() => window.scrollY)) + 380, 1600);
await caption("How it's built", "Two batched CMC calls: assets/list, then quotes/latest for 100 assets at once. Two credits for the whole market.", 5200);
await click(page.getByRole("button", { name: "ETF" }));
await caption("Filter and sort", "Filter by stocks, ETFs or commodities. Sort by spread, tokenized cap, volume or issuer concentration.", 3800);
await click(page.getByRole("button", { name: "All" }));
await hideCaption();

// Issuers + receipts
await scrollToEl("#issuers", 70, 1600);
await caption("02 · Issuer report card", "Across 100 assets: how far each issuer's tokens sit from the others, how often they stay within ±25 bps, and how many are disconnected or unpriced.", 6000);
await scrollToEl("#receipts", 300, 1200);
await click(page.locator("#receipts summary"));
await caption("Proof, not claims", "Every view shows its receipts: the exact CMC endpoints, parameters, credits and CMC timestamps behind the numbers.", 5200);
await hideCaption();

// Gold assay
await go("/asset/gold");
await caption("03 · The assay: Gold", "Consensus, CMC's average tokenized price and the derivatives mark, side by side.", 4600);
await scrollTo(470, 1400);
await caption("Unit trap, handled", "CGO and VNXAU are priced per gram. A naive comparison says they're 97% cheap. ASSAY detects the unit and normalizes.", 5600);
await caption("Findings, computed", "Every sentence here is calculated from the numbers on the page: no LLM text and no guesses.", 4400);
await hideCaption();

// Picker
const amt = page.locator("#amt");
await pointAt(amt);
await caption("04 · Wrapper picker", "Enter a ticket size. Wrappers are ranked by premium plus estimated market impact from 24h volume and 7-day volatility.", 4200);
await click(page.getByRole("button", { name: "$250K" }));
await wait(1200);
await click(page.getByRole("button", { name: "$2.5M" }));
await caption("Size changes the answer", "At $2.5M the thin wrappers fall away: the order would be a large share of their daily volume.", 5200);
await hideCaption();

// Ledger
await scrollToEl("table.ledger", 160, 1600);
await caption("The ledger", "Each wrapper graded A–F: tracking 40, liquidity 35, size 15, data 10. Hover a grade for its parts.", 4800);
await pointAt(page.locator("table.ledger .grade").first());
await wait(1200);
await hideCaption();

// History
await scrollToEl(".chart-wrap", 200, 1800);
await caption("05 · Does the gap persist?", "Seven days, hourly: CMC's RWA history joined to each token's own history from the v3 endpoint. Weekends shaded.", 5200);
const chart = page.locator(".chart-wrap svg");
const cb = await chart.boundingBox();
if (cb) {
  for (const fx of [0.25, 0.45, 0.62, 0.8]) {
    await page.mouse.move(cb.x + cb.width * fx, cb.y + cb.height * 0.5, { steps: 12 });
    await page.evaluate(([x, y]) => {
      const c = document.getElementById("demo-cursor");
      c.style.left = `${x}px`;
      c.style.top = `${y}px`;
    }, [cb.x + cb.width * fx, cb.y + cb.height * 0.5]);
    await wait(900);
  }
}
await scrollTo((await page.evaluate(() => window.scrollY)) + 420, 1400);
await caption("Structural or noise?", "XAUt and PAXG hug the average. Others run a premium that lasts for days. That gap is a real cost of picking the wrong wrapper.", 6200);
await hideCaption();

// Tesla disconnected
await go("/asset/tesla");
await scrollToEl("table.ledger", 160, 1400);
await caption("06 · Disconnected tokens", "One TSLA wrapper is priced about 4× the others. ASSAY flags it F and keeps it out of the consensus instead of averaging it in.", 6200);
await hideCaption();

// JSON
await go("/api/asset/gold");
await prep();
await caption("For bots and agents", "The same assay as JSON at /api/asset/&lt;slug&gt; and /api/scan, with the CMC receipts included.", 5000);
await hideCaption();

// Close
await go("/");
await card(
  `<div class="lock">${MARK}ASSAY</div><h1>Know which token<br><em>you're really holding.</em></h1><p>assay-rwa.vercel.app · github.com/duongnq2798/assay-rwa · #BuildwithCMC</p>`,
  6000,
);

await ctx.close();
await browser.close();
console.log("recorded");
