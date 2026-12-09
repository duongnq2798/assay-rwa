// Joins the recorded segments, lays each voiceover clip at its scene start, ducks the music
// under the voice and normalizes loudness. Output: docs/video/assay-demo.mp4 (+ .srt captions).
// Usage: node scripts/video/assemble.mjs
import { readFile, writeFile } from "node:fs/promises";
import { execFileSync } from "node:child_process";

const RAW = "docs/video/raw";
const { lead, timeline } = JSON.parse(await readFile(`${RAW}/timeline.json`, "utf8"));
const narration = JSON.parse(await readFile("scripts/video/narration.json", "utf8"));
const voFor = (seg) => (seg === "08a-touchstone" ? "08-gold" : narration.find((n) => n.id === seg)?.id);

let t = 0;
const voice = [];
for (const s of timeline) {
  const id = voFor(s.id);
  if (id) voice.push({ id, at: t + lead });
  s.start = t;
  t += s.seconds;
}
const total = t;
console.log("total", total.toFixed(2), "s");

await writeFile(`${RAW}/concat.txt`, timeline.map((s) => `file 'seg/${s.id}.mp4'`).join("\n"));
execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", `${RAW}/concat.txt`, "-c", "copy", `${RAW}/picture.mp4`]);

const inputs = ["-i", `${RAW}/picture.mp4`, "-i", `${RAW}/music.mp3`];
for (const v of voice) inputs.push("-i", `${RAW}/vo/${v.id}.mp3`);
const vf = voice.map((v, k) => `[${k + 2}:a]aresample=48000,adelay=${Math.round(v.at * 1000)}:all=1[v${k}]`).join(";");
const mixV = `${voice.map((_, k) => `[v${k}]`).join("")}amix=inputs=${voice.length}:normalize=0,apad,atrim=0:${total.toFixed(3)}[vox]`;
const music = `[1:a]aresample=48000,atrim=0:${total.toFixed(3)},volume=0.30,afade=t=in:d=1.5,afade=t=out:st=${(total - 3.5).toFixed(2)}:d=3.5[mus]`;
const duck = `[vox]asplit=2[vox1][vkey];[mus][vkey]sidechaincompress=threshold=0.03:ratio=6:attack=40:release=450[ducked]`;
const mix = `[vox1][ducked]amix=inputs=2:normalize=0,loudnorm=I=-14:TP=-1.5:LRA=11[aout]`;
execFileSync(
  "ffmpeg",
  ["-y", "-loglevel", "error", ...inputs, "-filter_complex", [vf, mixV, music, duck, mix].join(";"),
    "-map", "0:v", "-map", "[aout]", "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-movflags", "+faststart", "-t", total.toFixed(3), "docs/video/assay-demo.mp4"],
  { stdio: "inherit" },
);

// Captions from the narration text, one cue per sentence, spread over each clip by length.
const dur = (f) => Number(execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", f]).toString().trim());
const ts = (x) => {
  const ms = Math.round(x * 1000);
  const h = Math.floor(ms / 3600000), m = Math.floor((ms % 3600000) / 60000), s = Math.floor((ms % 60000) / 1000);
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")},${String(ms % 1000).padStart(3, "0")}`;
};
let n = 0;
const cues = [];
for (const v of voice) {
  const text = narration.find((x) => x.id === v.id).text.replace(/R W A/g, "RWA");
  // Captions use numerals where the voice spells numbers out.
  const CAPTION_FORMS = [["fifteen fifty-six","1556"],["twenty twenty-five","2025"],["one hundred","100"],["a hundred","100"],["forty basis points","40 basis points"],["nine assets","9 assets"],["twenty-five basis points","25 basis points"],["fifty basis points","50 basis points"],["ninety-seven percent","97%"],["two and a half million dollars","$2.5 million"],["twenty-five tests","25 tests"],["four times","4×"],["eight tokens from seven issuers","8 tokens from 7 issuers"]];
  const captionText = CAPTION_FORMS.reduce((s, [spoken, written]) => s.split(spoken).join(written), text);
  const parts = captionText.match(/[^.?!:]+[.?!:]?/g).map((s) => s.trim()).filter(Boolean);
  const len = dur(`${RAW}/vo/${v.id}.mp3`);
  const chars = parts.reduce((a, b) => a + b.length, 0);
  let c = v.at;
  for (const part of parts) {
    const d = (part.length / chars) * len;
    cues.push(`${++n}\n${ts(c)} --> ${ts(c + d - 0.05)}\n${part}\n`);
    c += d;
  }
}
await writeFile("docs/video/assay-demo.srt", cues.join("\n"));
console.log("wrote docs/video/assay-demo.mp4 and .srt");
