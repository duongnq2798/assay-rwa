// Builds src/data/snapshot.json, the labelled fallback used when the live CMC API is unavailable.
// Usage: start the dev server with CMC_SNAPSHOT_RECORD=1, then `node scripts/snapshot.mjs [baseUrl]`.
import { readFile, writeFile, rm } from "node:fs/promises";

const base = process.argv[2] ?? "http://localhost:3000";
const ASSETS = ["gold", "nvidia", "tesla", "silver"];

await rm(".snapshot-recording.json", { force: true });
const scan = await fetch(`${base}/api/scan`).then((r) => r.json());
const slugs = new Set(ASSETS);
for (const a of (scan.assets ?? []).slice(0, 12)) slugs.add(a.slug);
for (const slug of slugs) {
  const r = await fetch(`${base}/api/asset/${slug}`);
  console.log(r.status, slug);
}
const store = JSON.parse(await readFile(".snapshot-recording.json", "utf8"));
await writeFile("src/data/snapshot.json", JSON.stringify(store));
console.log(`snapshot: ${Object.keys(store).length} requests`);
