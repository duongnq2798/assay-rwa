// Frame-accurate page recorder: CDP screencast frames (JPEG q92) → H.264 via ffmpeg.
// Sharper than Playwright's built-in VP8 recorder, and each segment is cut to an exact length.
import { mkdir, rm, writeFile } from "node:fs/promises";
import { execFileSync } from "node:child_process";

export async function startRec(page, dir, { width = 1920, height = 1080 } = {}) {
  await rm(dir, { recursive: true, force: true });
  await mkdir(dir, { recursive: true });
  const cdp = await page.context().newCDPSession(page);
  const frames = [];
  const writes = [];
  let n = 0;
  cdp.on("Page.screencastFrame", ({ data, metadata, sessionId }) => {
    const name = `f${String(++n).padStart(6, "0")}.jpg`;
    frames.push({ name, t: metadata.timestamp });
    writes.push(writeFile(`${dir}/${name}`, Buffer.from(data, "base64")));
    cdp.send("Page.screencastFrameAck", { sessionId }).catch(() => {});
  });
  await cdp.send("Page.startScreencast", { format: "jpeg", quality: 92, maxWidth: width, maxHeight: height, everyNthFrame: 1 });
  // Nudge a repaint so the first frame arrives immediately.
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => r())));
  const started = Date.now() / 1000;

  return async function stop(outFile, seconds) {
    const ended = Date.now() / 1000;
    await cdp.send("Page.stopScreencast").catch(() => {});
    await Promise.all(writes);
    if (!frames.length) throw new Error("no frames captured for " + outFile);
    const lines = [];
    for (let i = 0; i < frames.length; i++) {
      const next = i + 1 < frames.length ? frames[i + 1].t : frames[i].t + (ended - started) - (frames[i].t - frames[0].t);
      const d = Math.max(0.001, next - frames[i].t);
      lines.push(`file '${frames[i].name}'`, `duration ${d.toFixed(4)}`);
    }
    lines.push(`file '${frames[frames.length - 1].name}'`);
    await writeFile(`${dir}/list.txt`, lines.join("\n"));
    execFileSync("ffmpeg", [
      "-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", `${dir}/list.txt`,
      "-vf", `scale=${width}:${height}:flags=lanczos,tpad=stop_mode=clone:stop_duration=8,fps=30,format=yuv420p`,
      "-t", seconds.toFixed(3), "-c:v", "libx264", "-preset", "medium", "-crf", "17", "-an", outFile,
    ]);
    await rm(dir, { recursive: true, force: true });
    return frames.length;
  };
}
