// Generates the voiceover, one MP3 per scene, with ElevenLabs (voice "Eric", model eleven_v3).
// Keys are read from .env.local and never written anywhere else.
// Usage: node --env-file=.env.local scripts/video/voice.mjs [sceneId ...]
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { existsSync } from "node:fs";

const VOICE_ID = "cjVigY5qzO86Huf0OWal"; // Eric - Smooth, Trustworthy (ElevenLabs premade)
const OUT = "docs/video/raw/vo";
const keys = [process.env.ELEVENLABS_VOICE_KEY_2, process.env.ELEVENLABS_VOICE_KEY_3, process.env.ELEVENLABS_MUSIC_KEY].filter(Boolean);
if (!keys.length) throw new Error("No ElevenLabs key in env");

const scenes = JSON.parse(await readFile("scripts/video/narration.json", "utf8"));
const only = process.argv.slice(2);
await mkdir(OUT, { recursive: true });

async function tts(text) {
  let last;
  for (const key of keys) {
    const res = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${VOICE_ID}?output_format=mp3_44100_128`, {
      method: "POST",
      headers: { "xi-api-key": key, "content-type": "application/json", accept: "audio/mpeg" },
      body: JSON.stringify({ text, model_id: "eleven_v3", voice_settings: { stability: 0.5, similarity_boost: 0.8 } }),
    });
    if (res.ok) return Buffer.from(await res.arrayBuffer());
    last = `${res.status} ${(await res.text()).slice(0, 200)}`;
    console.warn("key failed, trying next:", last);
  }
  throw new Error(last);
}

for (const s of scenes) {
  if (only.length && !only.includes(s.id)) continue;
  const file = `${OUT}/${s.id}.mp3`;
  if (!only.length && existsSync(file)) continue;
  await writeFile(file, await tts(s.text));
  console.log("ok", s.id);
}
