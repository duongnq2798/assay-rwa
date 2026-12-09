// Records every visual segment of the ASSAY demo film, timed to the voiceover clips.
// Real footage of the deployed app (CDP screencast, 1080p) plus title/research cards that use
// freely licensed archive images (see docs/video/assets/CREDITS.md).
// Usage: node scripts/video/film.mjs [baseUrl] [segmentId ...]   →  docs/video/raw/seg/*.mp4 + timeline.json
import { chromium } from "playwright";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { execFileSync } from "node:child_process";
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";
import { startRec } from "./rec.mjs";

const args = process.argv.slice(2);
const base = args[0]?.startsWith("http") ? args.shift() : "https://assay-rwa.vercel.app";
const only = new Set(args);
const ROOT = resolve(".");
const RAW = `${ROOT}/docs/video/raw`;
const SEG = `${RAW}/seg`;
const CARDS = `${RAW}/cards`;
await mkdir(SEG, { recursive: true });
await mkdir(CARDS, { recursive: true });

const dur = (f) => Number(execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", f]).toString().trim());
const vo = (id) => dur(`${RAW}/vo/${id}.mp3`);
const credits = JSON.parse(await readFile("docs/video/assets/credits.json", "utf8").catch(() => "[]"));
const research = JSON.parse(await readFile("docs/video/assets/research.json", "utf8").catch(() => "[]"));
const asset = (re) => credits.find((c) => re.test(`${c.file} ${c.subject}`));
const img = (c) => (c ? pathToFileURL(`${ROOT}/docs/video/assets/${c.file}`).href : "");

// ---------- shared look ----------
const FONTS = `<link rel="preconnect" href="https://fonts.googleapis.com"><link href="https://fonts.googleapis.com/css2?family=Instrument+Sans:wght@400;500;600;700&family=Instrument+Serif:ital@0;1&family=JetBrains+Mono:wght@400;500&display=swap" rel="stylesheet">`;
const MARK = (s = 64, ink = "#16140f") =>
  `<svg width="${s}" height="${s}" viewBox="0 0 32 32"><circle cx="16" cy="16" r="12.6" fill="none" stroke="${ink}" stroke-width="3"/><circle cx="16" cy="16" r="1.8" fill="${ink}"/><circle cx="20.6" cy="12.2" r="3.9" fill="#d9441c"/></svg>`;
const CARD_CSS = `
*{box-sizing:border-box;margin:0;padding:0}
html,body{width:1280px;height:720px;overflow:hidden;background:#f2eee4;color:#16140f;font-family:'Instrument Sans',system-ui}
.serif{font-family:'Instrument Serif',serif;font-weight:400}
.mono{font-family:'JetBrains Mono',monospace}
.eyebrow{font-family:'JetBrains Mono',monospace;font-size:13px;letter-spacing:.16em;text-transform:uppercase}
.credit{position:absolute;right:20px;bottom:16px;font-family:'JetBrains Mono',monospace;font-size:12.5px;letter-spacing:.03em;color:#f2eee4;background:rgba(22,20,15,.8);padding:6px 10px}
.inkbox{position:absolute;left:48px;bottom:48px;background:#16140f;color:#f2eee4;padding:22px 28px 24px;box-shadow:7px 7px 0 #d9441c;max-width:560px}
.credit.ink{color:#5f5a4f;text-shadow:none}
.photo{position:absolute;inset:0;background-size:cover;background-position:center;will-change:transform}
.kb{animation:kb var(--d,12s) linear forwards}
@keyframes kb{from{transform:scale(1.02) translate(0,0)}to{transform:scale(1.14) translate(-1.5%,-1.2%)}}
.kb2{animation:kb2 var(--d,12s) linear forwards}
@keyframes kb2{from{transform:scale(1.14) translate(1.2%,0)}to{transform:scale(1.03) translate(0,0)}}
.in{opacity:0;transform:translateY(14px);animation:in .7s cubic-bezier(.2,.7,.1,1) forwards}
@keyframes in{to{opacity:1;transform:none}}
.fade{opacity:0;animation:fade 1s ease forwards}
@keyframes fade{to{opacity:1}}
.out{animation:out .8s ease forwards}
@keyframes out{to{opacity:0}}
.grain{position:absolute;inset:0;pointer-events:none;background:radial-gradient(ellipse at center,transparent 55%,rgba(10,8,4,.45) 100%)}
`;
const page = (body, extraCss = "") => `<!doctype html><html><head><meta charset="utf-8">${FONTS}<style>${CARD_CSS}${extraCss}</style></head><body>${body}</body></html>`;

// ---------- browser ----------
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1.5 });
const p = await ctx.newPage();
const wait = (ms) => p.waitForTimeout(ms);
for (const path of ["/", "/asset/gold", "/asset/nvidia", "/asset/tesla", "/method"]) await fetch(base + path).catch(() => {});

const OVERLAY_CSS = `
#demo-cursor{position:fixed;width:20px;height:20px;border-radius:50%;background:rgba(217,68,28,.28);border:2px solid #d9441c;z-index:99998;pointer-events:none;transform:translate(-50%,-50%);transition:left .6s cubic-bezier(.2,.7,.1,1),top .6s cubic-bezier(.2,.7,.1,1)}
#demo-chap{position:fixed;left:24px;bottom:22px;z-index:99999;background:#16140f;color:#f2eee4;padding:9px 14px 9px;font:500 12px/1 'JetBrains Mono',monospace;letter-spacing:.14em;text-transform:uppercase;box-shadow:4px 4px 0 #d9441c;opacity:0;transform:translateY(6px);transition:opacity .4s,transform .4s}
#demo-chap.on{opacity:1;transform:none}
#demo-chap b{color:#d9441c;font-weight:500;margin-right:8px}
#demo-tip{position:fixed;z-index:99999;background:#16140f;color:#f2eee4;padding:10px 13px;font:400 13px/1.45 'JetBrains Mono',monospace;max-width:420px;box-shadow:4px 4px 0 #d9441c;pointer-events:none}
html{scroll-behavior:auto!important}
`;
async function prep() {
  await p.addStyleTag({ content: OVERLAY_CSS });
  await p.evaluate(() => {
    const c = document.createElement("div");
    c.id = "demo-cursor";
    c.style.left = "-40px";
    c.style.top = "-40px";
    document.body.appendChild(c);
  });
}
async function go(path) {
  await p.goto(base + path, { waitUntil: "networkidle" });
  await p.evaluate(() => document.fonts.ready);
  await prep();
}
async function chapter(num, label) {
  await p.evaluate(
    ([n, l]) => {
      let el = document.getElementById("demo-chap");
      if (!el) {
        el = document.createElement("div");
        el.id = "demo-chap";
        document.body.appendChild(el);
      }
      el.innerHTML = `<b>${n}</b>${l}`;
      requestAnimationFrame(() => el.classList.add("on"));
    },
    [num, label],
  );
}
async function scrollTo(y, ms = 1400) {
  await p.evaluate(
    ([target, d]) =>
      new Promise((res) => {
        const start = window.scrollY;
        const t0 = performance.now();
        const step = (t) => {
          const k = Math.min(1, (t - t0) / d);
          const e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
          window.scrollTo(0, start + (target - start) * e);
          if (k < 1) requestAnimationFrame(step);
          else res();
        };
        requestAnimationFrame(step);
      }),
    [y, ms],
  );
}
const yOf = (sel, offset = 80) =>
  p.evaluate(([s, o]) => {
    const el = document.querySelector(s);
    return el ? el.getBoundingClientRect().top + window.scrollY - o : window.scrollY;
  }, [sel, offset]);
async function cursorTo(x, y) {
  await p.evaluate(([x, y]) => {
    const c = document.getElementById("demo-cursor");
    c.style.left = `${x}px`;
    c.style.top = `${y}px`;
  }, [x, y]);
  await p.mouse.move(x, y, { steps: 10 });
}
async function pointAt(locator, dx = 0.5, dy = 0.5) {
  const b = await locator.boundingBox();
  if (!b) return null;
  await cursorTo(b.x + b.width * dx, b.y + b.height * dy);
  return b;
}
async function tip(text, x, y) {
  await p.evaluate(([t, x, y]) => {
    let el = document.getElementById("demo-tip");
    if (!el) {
      el = document.createElement("div");
      el.id = "demo-tip";
      document.body.appendChild(el);
    }
    el.textContent = t;
    el.style.display = "block";
    const w = el.offsetWidth, h = el.offsetHeight;
    el.style.left = `${Math.max(16, Math.min(x, innerWidth - w - 16))}px`;
    el.style.top = `${Math.max(16, Math.min(y, innerHeight - h - 70))}px`;
  }, [text, x, y]);
}
const untip = () => p.evaluate(() => document.getElementById("demo-tip")?.remove());

// Segment runner: records exactly `seconds`, running `script(at)` where at(s) waits until s seconds in.
const timeline = [];
async function segment(id, seconds, setup, script) {
  timeline.push({ id, seconds });
  if (only.size && !only.has(id)) return;
  await setup();
  const stop = await startRec(p, `${RAW}/frames-${id}`);
  const t0 = Date.now();
  const at = async (s) => {
    const left = t0 + s * 1000 - Date.now();
    if (left > 0) await wait(left);
  };
  await script(at);
  await at(seconds + 0.15);
  const n = await stop(`${SEG}/${id}.mp4`, seconds);
  console.log(`${id}  ${seconds.toFixed(2)}s  ${n} frames`);
}
async function cardSegment(id, seconds, html, script = async () => {}) {
  await segment(
    id,
    seconds,
    async () => {
      const f = `${CARDS}/${id}.html`;
      await writeFile(f, html);
      await p.goto(pathToFileURL(f).href, { waitUntil: "load" });
      await p.evaluate(() => document.fonts.ready);
      await p.evaluate(() => document.body.classList.add("ready"));
    },
    script,
  );
}

// ---------- scenes ----------
const LEAD = 0.5;
const TAIL = 0.7;
const S = (id, extra = 0) => LEAD + vo(id) + TAIL + extra;

// 01 · Agricola
{
  const byFile = (n) => credits.find((c) => c.file === n);
  const a1 = byFile("crops/agricola-round-assay-furnace-crop.jpg");
  const a2 = byFile("crops/agricola-assay-balances-crop.jpg");
  const d = S("01-agricola", 0.6);
  await cardSegment(
    "01-agricola",
    d,
    page(
      `<div class="photo kb" style="--d:${d}s;background-image:url('${img(a1)}');filter:sepia(.25) contrast(1.05)"></div>
       <div class="photo" id="b2" style="opacity:0;transition:opacity 1.4s;background-image:url('${img(a2)}');filter:sepia(.25) contrast(1.05)"></div>
       <div class="grain"></div>
       <div class="inkbox in" style="animation-delay:.5s">
         <div class="eyebrow" style="color:#d9441c">1556 · Agricola, De re metallica</div>
         <div class="serif in" style="animation-delay:1.1s;font-size:64px;line-height:1;margin-top:12px">Assay <em style="font-size:30px;opacity:.85">(n.)</em></div>
         <div class="in" style="animation-delay:1.6s;font-size:21px;max-width:470px;margin-top:10px;line-height:1.35">A test of what a metal really is, before anyone pays for it.</div>
       </div>
       <div class="credit" id="c1">${a1?.shortCredit ?? ""}</div>`,
    ),
    async (at) => {
      if (a2) {
        await at(LEAD + 6.2);
        await p.evaluate((c) => {
          document.getElementById("b2").style.opacity = 1;
          document.getElementById("b2").classList.add("kb2");
          document.getElementById("c1").textContent = c;
        }, a2.shortCredit);
      }
    },
  );
}

// 02 · Title
await cardSegment(
  "02-title",
  S("02-title", 0.4),
  page(`<div style="position:absolute;inset:0;display:flex;flex-direction:column;justify-content:center;padding:0 96px">
    <div class="in" style="display:flex;align-items:center;gap:14px;font-weight:700;font-size:28px;letter-spacing:.3em">${MARK(52)}ASSAY</div>
    <h1 class="serif in" style="animation-delay:.35s;font-size:104px;line-height:.95;letter-spacing:-.02em;margin-top:26px">Same asset.<br><em style="color:#d9441c">Different price.</em></h1>
    <p class="eyebrow in" style="animation-delay:.8s;color:#48443a;margin-top:34px;font-size:14px">Tokenized-asset wrapper intelligence · built on the CoinMarketCap RWA API</p></div>`),
);

// 03 · Research board
{
  const nyse = asset(/(nyse|stock.?exchange|wall.?street)/i);
  const pick = (re) => research.find((r) => re.test(r.publisher));
  const facts = [
    { dateLabel: "30 Jun 2025", short: "Backed launches xStocks: 60+ tokenized US stocks on Solana", ...pick(/Backed/) },
    { dateLabel: "30 Jun 2025", short: "Robinhood launches stock tokens for EU customers, on Arbitrum", ...pick(/Robinhood/) },
    { dateLabel: "3 Sep 2025", short: "Ondo Global Markets debuts 100+ tokenized US stocks and ETFs", ...pick(/Block/) },
  ].map((f) => ({ ...f, publisher: f.publisher.replace(/ (.*)$/, "") }));
  const d = S("03-research");
  const nvda = [
    ["NVDAB", "bStocks", 40215], ["NVDAX", "Backed", 36992], ["NVDA", "Robinhood", 40685], ["NVDAc", "Coinbase", 42461],
    ["rNVDA", "Reality", 40605], ["NVDAon", "Ondo", 38093], ["WNVDAX", "Backed", 37270], ["NVDA.D", "Dinari", null],
  ];
  const chip = ([s, i, id], k) =>
    `<div class="chip" style="animation-delay:${(k * 0.12).toFixed(2)}s">${id ? `<img src="https://s2.coinmarketcap.com/static/img/coins/64x64/${id}.png">` : `<span class="dot"></span>`}<b>${s}</b><span>${i}</span></div>`;
  await cardSegment(
    "03-research",
    d,
    page(
      `<div class="photo kb" style="--d:${d}s;background-image:url('${img(nyse)}');filter:grayscale(.35) brightness(.55)"></div>
       <div class="grain"></div>
       <div style="position:absolute;left:56px;top:46px;color:#f2eee4"><div class="eyebrow">Research · tokenized stocks</div>
         <div class="serif" style="font-size:50px;line-height:1.02;margin-top:10px;max-width:560px">2025: Wall Street<br>moves on-chain</div></div>
       <div id="facts" style="position:absolute;right:52px;top:46px;width:560px">
         ${facts
           .map(
             (f, k) => `<div class="fact" id="f${k}"><div class="eyebrow" style="color:#d9441c">${f.dateLabel ?? f.date}</div>
             <div class="ft">${f.short ?? f.claim}</div><div class="src">Source: ${f.publisher}${f.title ? ` — “${f.title}”` : ""}</div></div>`,
           )
           .join("")}
       </div>
       <div id="cmc" style="position:absolute;left:56px;right:52px;bottom:52px;opacity:0;transition:opacity .6s">
         <div class="eyebrow" style="color:#d9441c">CoinMarketCap RWA API · Nvidia today</div>
         <div class="serif" style="color:#f2eee4;font-size:46px;line-height:1;margin:8px 0 18px">8 tokens. 7 issuers. 1 share.</div>
         <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:12px" id="chips"></div>
       </div>
       <div class="credit">${nyse?.shortCredit ?? ""}</div>`,
      `.fact{background:rgba(242,238,228,.96);padding:14px 18px 13px;margin-bottom:12px;box-shadow:5px 5px 0 #d9441c;opacity:0;transform:translateX(24px);transition:opacity .6s,transform .6s cubic-bezier(.2,.7,.1,1)}
       .fact.on{opacity:1;transform:none}
       .ft{font-size:19px;line-height:1.3;margin-top:5px}
       .src{font-family:'JetBrains Mono',monospace;font-size:12.5px;color:#5f5a4f;margin-top:6px;line-height:1.4}
       .chip{display:flex;align-items:center;gap:12px;background:#f2eee4;padding:12px 16px 12px 12px;box-shadow:4px 4px 0 #d9441c;opacity:0;animation:in .5s cubic-bezier(.2,.7,.1,1) forwards}
       .chip img{width:34px;height:34px;border-radius:50%}
       .chip .dot{width:34px;height:34px;border-radius:50%;background:#d6d0c2}
       .chip b{font-family:'JetBrains Mono',monospace;font-size:19px;font-weight:500}
       .chip span{font-size:15px;color:#5f5a4f;margin-left:auto}`,
    ),
    async (at) => {
      // Reveal each launch as the voice names it (sentence starts measured from the VO clip).
      const marks = [4.2, 6.5, 9.8];
      for (let k = 0; k < facts.length; k++) {
        await at(LEAD + marks[k]);
        await p.evaluate((k) => document.getElementById(`f${k}`).classList.add("on"), k);
      }
      await at(LEAD + 12.5);
      await p.evaluate((html) => {
        document.getElementById("facts").classList.add("out");
        document.getElementById("cmc").style.opacity = 1;
        document.getElementById("chips").innerHTML = html;
      }, nvda.map(chip).join(""));
    },
  );
}

// 04 · Problem: Nvidia's wrappers on one line
await segment(
  "04-problem",
  S("04-problem"),
  async () => {
    await go("/asset/nvidia");
    await scrollTo(0, 10);
  },
  async (at) => {
    await chapter("NVDA", "8 tokens · 1 share");
    await at(1.4);
    await scrollTo(250, 1600);
    const strip = p.locator("svg").filter({ has: p.locator("circle") }).first();
    const b = await strip.boundingBox();
    if (b) {
      for (const [k, fx] of [[2.4, 0.2], [4.4, 0.55], [6.6, 0.8], [9, 0.45]]) {
        await at(k);
        await cursorTo(b.x + b.width * fx, b.y + b.height * 0.5);
      }
    }
    await at(10.2);
    await scrollTo(470, 1800);
  },
);

// 05 · Intro: the home page
await segment(
  "05-intro",
  S("05-intro"),
  async () => {
    await go("/");
  },
  async (at) => {
    await at(5.5);
    await scrollTo(260, 3500);
  },
);

// 06 · Scanner
await segment(
  "06-scanner",
  S("06-scanner"),
  async () => {
    await go("/");
    await scrollTo(await yOf("#scanner", 20), 10);
  },
  async (at) => {
    await chapter("01", "Dispersion scanner");
    await at(2.0);
    const rows = p.locator("#scanner tbody tr");
    await pointAt(rows.nth(0).locator("svg").first(), 0.15);
    await at(4.2);
    await pointAt(rows.nth(0).locator("svg").first(), 0.92);
    await at(7.3);
    await pointAt(rows.nth(3).locator("svg").first(), 0.4);
    await at(9.5);
    await pointAt(p.getByText(/\d+ assets/i).first());
    await at(13.5);
    const etf = p.getByRole("button", { name: "ETF" });
    await pointAt(etf);
    await etf.click();
    await at(16.4);
    await pointAt(p.locator("#scanner th", { hasText: /spread/i }).first());
    await at(18.5);
    const all = p.getByRole("button", { name: "All" });
    await pointAt(all);
    await all.click();
    await scrollTo(await yOf("#scanner", 20), 600);
  },
);

// 07 · Issuers + receipts
await segment(
  "07-issuers",
  S("07-issuers"),
  async () => {
    await go("/");
    await scrollTo(await yOf("#issuers", 20), 10);
  },
  async (at) => {
    await chapter("02", "Issuer report card");
    await at(2);
    await pointAt(p.locator("#issuers tbody tr").nth(0));
    await at(4.5);
    await pointAt(p.locator("#issuers tbody tr").nth(3));
    await at(LEAD + 7.9);
    await scrollTo(await yOf("#receipts", 160), 1300);
    await chapter("03", "Receipts");
    const sum = p.locator("#receipts summary").first();
    await pointAt(sum);
    await sum.click();
    await at(LEAD + 10.5);
    await scrollTo((await p.evaluate(() => window.scrollY)) + 200, 1400);
  },
);

// 08 · Gold: touchstone (card) → gold assay (app)
{
  const stone = credits.find((c) => c.file === "touchstones-with-gold-streak.jpg");
  const goldDur = S("08-gold");
  const cardDur = LEAD + 4.3;
  await cardSegment(
    "08a-touchstone",
    cardDur,
    page(
      `<div class="photo kb" style="--d:${cardDur + 1}s;left:420px;background-image:url('${img(stone)}')"></div>
       <div style="position:absolute;left:0;top:0;bottom:0;width:420px;background:#f2eee4;padding:64px 48px;display:flex;flex-direction:column;justify-content:center">
         <div class="eyebrow in" style="color:#d9441c">The touchstone test</div>
         <div class="serif in" style="animation-delay:.25s;font-size:84px;line-height:1;margin-top:10px">Gold</div>
         <div class="in" style="animation-delay:.6s;font-size:19px;line-height:1.4;margin-top:14px;color:#2b2822">Streak the metal across black stone and compare the colour. ASSAY compares the price.</div></div>
       <div class="credit">${stone?.shortCredit ?? ""}</div>`,
    ),
  );
  await segment(
    "08b-gold",
    goldDur - cardDur,
    async () => {
      await go("/asset/gold");
    },
    async (at) => {
      await chapter("04", "The assay · Gold");
      const cells = p.locator(".ref-grid > div");
      await at(0.6);
      await pointAt(cells.nth(0));
      await at(1.7);
      await pointAt(cells.nth(1));
      await at(2.8);
      await pointAt(cells.nth(2));
      await at(5.2);
      await scrollTo(await yOf("table.ledger", 130), 1600);
      const cgo = p.locator("table.ledger tbody tr", { hasText: /CGO|VNXAU/ }).first();
      await at(7.3);
      const b = await pointAt(cgo.locator("td").nth(2));
      if (b) await tip("Priced per gram · ×31.1035 g/oz → normalized before comparing", b.x - 330, b.y + b.height + 8);
      await at(goldDur - cardDur - 1.2);
      await untip();
    },
  );
}

// 09 · Picker
await segment(
  "09-picker",
  S("09-picker"),
  async () => {
    await go("/asset/gold");
    await scrollTo(await yOf("#amt", 260), 10);
  },
  async (at) => {
    await chapter("05", "Wrapper picker");
    await at(1.0);
    await pointAt(p.locator("#amt"));
    await at(3.4);
    const b1 = p.getByRole("button", { name: "$250K" });
    await pointAt(b1);
    await b1.click();
    await at(LEAD + 7.6);
    const b2 = p.getByRole("button", { name: "$2.5M" });
    await pointAt(b2);
    await b2.click();
    await at(LEAD + 9.4);
    await pointAt(p.locator(".pick-list li").last());
  },
);

// 10 · Ledger grades
await segment(
  "10-ledger",
  S("10-ledger"),
  async () => {
    await go("/asset/nvidia");
    await scrollTo(await yOf("table.ledger", 150), 10);
  },
  async (at) => {
    await chapter("06", "The ledger · A–F");
    const grades = p.locator("table.ledger tbody tr [title]");
    for (const [t, i] of [[1.6, 0], [5.4, 3]]) {
      await at(t);
      const g = grades.nth(i);
      const b = await pointAt(g);
      const title = await g.getAttribute("title").catch(() => null);
      if (b && title) await tip(title, b.x + 34, b.y - 6);
      await at(t + 3.2);
      await untip();
    }
    await at(LEAD + 8.3);
    await pointAt(p.locator("table.ledger tbody tr .flags").first());
  },
);

// 11 · History
await segment(
  "11-history",
  S("11-history"),
  async () => {
    await go("/asset/gold");
    await scrollTo(await yOf(".chart-wrap", 150), 10);
  },
  async (at) => {
    await chapter("07", "7 days · hourly");
    const svg = p.locator(".chart-wrap svg").first();
    const b = await svg.boundingBox();
    if (b) {
      let t = 1.0;
      for (const fx of [0.12, 0.3, 0.48, 0.66, 0.84, 0.95]) {
        await at(t);
        await cursorTo(b.x + b.width * fx, b.y + b.height * 0.45);
        t += 2.2;
      }
    }
    await at(LEAD + 13.6);
    await scrollTo((await p.evaluate(() => window.scrollY)) + 330, 1400);
  },
);

// 12 · Tesla: disconnected wrapper
await segment(
  "12-tesla",
  S("12-tesla"),
  async () => {
    await go("/asset/tesla");
    await scrollTo(await yOf("table.ledger", 150), 10);
  },
  async (at) => {
    await chapter("08", "Disconnected · TSLA");
    const row = p.locator("table.ledger tbody tr", { hasText: /Hyperliquid/ }).first();
    await row.scrollIntoViewIfNeeded();
    await at(1.5);
    const b = await pointAt(row.locator("td").nth(2));
    if (b) await tip("Hyperliquid TSLA ≈ 4× the share price → graded F, kept out of consensus", b.x - 380, b.y + b.height + 8);
    await at(S("12-tesla") - 1);
    await untip();
  },
);

// 13 · Under the hood (card with the real test run)
{
  const d = S("13-build");
  const lines = [
    ["GET", "/v5/real-world-assets/assets/list"],
    ["GET", "/v5/real-world-assets/quotes/latest"],
    ["GET", "/v5/real-world-assets/quotes/historical"],
    ["GET", "/v3/cryptocurrency/quotes/historical"],
    ["GET", "/v5/real-world-assets/issuers/list"],
  ];
  await cardSegment(
    "13-build",
    d,
    page(
      `<div style="position:absolute;inset:0;padding:52px 64px;display:grid;grid-template-columns:1fr 1fr;gap:44px">
        <div><div class="eyebrow" style="color:#d9441c">Under the hood</div>
          <div class="serif" style="font-size:54px;line-height:1;margin-top:12px">Five endpoints.<br>No invented data.</div>
          <ul id="pts" style="list-style:none;margin-top:28px;font-size:19px;line-height:1.5">
            <li class="pt">API key stays on the server, never in the browser</li>
            <li class="pt">CMC unreachable? A labelled snapshot of real responses</li>
            <li class="pt">25 unit tests on the analytics and API client</li>
            <li class="pt">Open method page: every formula, every threshold</li>
          </ul></div>
        <div class="term"><div class="bar"><i></i><i></i><i></i><span>assay · server</span></div>
          <pre id="t1">${lines.map(([m, e]) => `<span class="m">${m}</span> pro-api.coinmarketcap.com${e}`).join("\n")}</pre>
          <pre id="t2" style="opacity:0;transition:opacity .5s">$ npm test\n\n <span class="ok">✓</span> src/lib/assay/analytics.test.ts\n <span class="ok">✓</span> src/lib/cmc/client.test.ts\n\n Test Files  <span class="ok">2 passed</span> (2)\n      Tests  <span class="ok">25 passed</span> (25)</pre></div></div>`,
      `.pt{opacity:0;transform:translateY(8px);transition:opacity .5s,transform .5s;padding-left:18px;position:relative;margin-bottom:6px}
       .pt.on{opacity:1;transform:none}.pt:before{content:"";position:absolute;left:0;top:.62em;width:8px;height:8px;background:#d9441c}
       .term{background:#16140f;color:#e9e4d8;box-shadow:8px 8px 0 #d9441c;align-self:center}
       .bar{display:flex;gap:7px;align-items:center;padding:12px 14px;border-bottom:1px solid #2f2b23}.bar i{width:10px;height:10px;border-radius:50%;background:#48443a}
       .bar span{margin-left:10px;font:12px 'JetBrains Mono',monospace;color:#8a8475}
       pre{font:13.5px/1.75 'JetBrains Mono',monospace;padding:16px 18px;white-space:pre-wrap}
       .m{color:#d9441c}.ok{color:#7fbf7a}`,
    ),
    async (at) => {
      const marks = [1.5, 4.1, 5.9, 8.6, 10.2];
      for (let k = 0; k < 4; k++) {
        await at(LEAD + marks[k + 1] - 0.2);
        await p.evaluate((k) => document.querySelectorAll(".pt")[k].classList.add("on"), k);
        if (k === 2) await p.evaluate(() => (document.getElementById("t2").style.opacity = 1, document.getElementById("t1").style.display = "none"));
      }
    },
  );
}

// 14 · Close
await cardSegment(
  "14-close",
  S("14-close", 1.6),
  page(`<div style="position:absolute;inset:0;display:flex;flex-direction:column;justify-content:center;padding:0 96px">
    <div class="in" style="display:flex;align-items:center;gap:14px;font-weight:700;font-size:28px;letter-spacing:.3em">${MARK(52)}ASSAY</div>
    <h1 class="serif in" style="animation-delay:.3s;font-size:92px;line-height:.98;letter-spacing:-.02em;margin-top:26px">Test the token,<br><em style="color:#d9441c">before you trust the price.</em></h1>
    <p class="mono in" style="animation-delay:.9s;color:#48443a;margin-top:36px;font-size:16px;line-height:1.8">assay-rwa.vercel.app<br>github.com/duongnq2798/assay-rwa<br>Built on the CoinMarketCap API · #BuildwithCMC</p></div>`),
);

// 15 · Credits (no voice)
await cardSegment(
  "15-credits",
  5.2,
  page(`<div style="position:absolute;inset:0;padding:64px 96px;display:flex;flex-direction:column;justify-content:center">
    <div class="eyebrow" style="color:#d9441c">Credits</div>
    <div style="font-size:15px;line-height:1.75;margin-top:18px;color:#2b2822">
      Market data: CoinMarketCap Pro API, recorded live on 9 Dec 2026. Footage: the deployed app, unedited.<br>
      Voice: ElevenLabs (Eric, Eleven v3). Music: Eleven Music.<br><br>
      ${credits.map((c) => `${c.subject}: ${c.author} · ${c.license} · Wikimedia Commons`).join("<br>")}
    </div>
    <p class="mono" style="margin-top:22px;font-size:12px;color:#5f5a4f">Full source links: docs/video/assets/CREDITS.md · Research sources: docs/video/assets/RESEARCH.md</p></div>`),
);

await writeFile(`${RAW}/timeline.json`, JSON.stringify({ lead: LEAD, tail: TAIL, timeline }, null, 2));
await ctx.close();
await browser.close();
console.log("done");
