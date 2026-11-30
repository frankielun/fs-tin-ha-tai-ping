// Generates the MVP SFX set as small mono 16-bit WAV files under assets/sfx/.
// Run: node scripts/gen-sfx.mjs
// Deterministic, dependency-free synthesis: keep files short and quiet — the
// game mixes these below SFX-comfort levels and applies player volume too.
import { mkdirSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const outDir = path.join(root, "assets", "sfx");
mkdirSync(outDir, { recursive: true });

const SAMPLE_RATE = 22050;

// Deterministic PRNG so regenerating produces identical files.
let seed = 0x51f15e;
function random() {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return seed / 0x100000000;
}

function writeWav(name, samples) {
  const data = Buffer.alloc(samples.length * 2);
  for (let i = 0; i < samples.length; i += 1) {
    const clamped = Math.max(-1, Math.min(1, samples[i]));
    data.writeInt16LE(Math.round(clamped * 32767), i * 2);
  }
  const header = Buffer.alloc(44);
  header.write("RIFF", 0);
  header.writeUInt32LE(36 + data.length, 4);
  header.write("WAVE", 8);
  header.write("fmt ", 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20); // PCM
  header.writeUInt16LE(1, 22); // mono
  header.writeUInt32LE(SAMPLE_RATE, 24);
  header.writeUInt32LE(SAMPLE_RATE * 2, 28);
  header.writeUInt16LE(2, 32);
  header.writeUInt16LE(16, 34);
  header.write("data", 36);
  header.writeUInt32LE(data.length, 40);
  writeFileSync(path.join(outDir, name), Buffer.concat([header, data]));
  console.log(`wrote assets/sfx/${name} (${(44 + data.length) / 1024 | 0} KiB)`);
}

function seconds(n) { return Math.round(n * SAMPLE_RATE); }

// One-pole low-pass, applied forward+backward for a soft band-limited noise.
function lowpass(samples, alpha) {
  const out = samples.slice();
  let s = 0;
  for (let i = 0; i < out.length; i += 1) { s += alpha * (out[i] - s); out[i] = s; }
  s = 0;
  for (let i = out.length - 1; i >= 0; i -= 1) { s += alpha * (out[i] - s); out[i] = s; }
  return out;
}

// 1. RPS throw — short airy whoosh with a falling sweep.
{
  const n = seconds(0.24);
  const noise = Array.from({ length: n }, () => random() * 2 - 1);
  const filtered = lowpass(noise, 0.16);
  const out = new Array(n).fill(0);
  for (let i = 0; i < n; i += 1) {
    const t = i / n;
    // Fade in fast, fall off after the mid-point; slight pitch tilt via resample-ish gain.
    const env = Math.sin(Math.PI * Math.min(1, t * 1.25)) * (1 - t * 0.55);
    const sweep = 0.55 + 0.45 * Math.sin(Math.PI * t);
    out[i] = filtered[i] * env * sweep * 0.85;
  }
  writeWav("rps-throw.wav", out);
}

// 2. Cannon fire — low thump sweep plus a fast noise crack.
{
  const n = seconds(0.42);
  const out = new Array(n).fill(0);
  const noise = lowpass(Array.from({ length: n }, () => random() * 2 - 1), 0.5);
  for (let i = 0; i < n; i += 1) {
    const t = i / SAMPLE_RATE;
    const decay = Math.exp(-t * 9);
    const thump = Math.sin(2 * Math.PI * (95 - 55 * (t / 0.42)) * t) * decay * 0.9;
    const crack = noise[i] * Math.exp(-t * 34) * 0.55;
    out[i] = thump + crack;
  }
  writeWav("cannon-fire.wav", out);
}

// 3. Shield shatter — glassy pings plus debris crackle.
{
  const n = seconds(0.5);
  const out = new Array(n).fill(0);
  const pings = 9;
  for (let p = 0; p < pings; p += 1) {
    const start = seconds(random() * 0.09);
    const freq = 1900 + random() * 3800;
    const len = seconds(0.16 + random() * 0.14);
    const gain = 0.28 + random() * 0.2;
    for (let i = 0; i < len && start + i < n; i += 1) {
      const t = i / SAMPLE_RATE;
      out[start + i] += Math.sin(2 * Math.PI * freq * t) * Math.exp(-t * 17) * gain;
    }
  }
  const crackle = Array.from({ length: n }, () => random() * 2 - 1);
  for (let i = 0; i < n; i += 1) {
    const t = i / SAMPLE_RATE;
    out[i] += crackle[i] * Math.exp(-t * 11) * 0.22;
  }
  writeWav("shatter.wav", out);
}

// Short plucked tone for the match stings.
function tone(out, startSample, freq, lengthSeconds, gain) {
  const len = seconds(lengthSeconds);
  for (let i = 0; i < len && startSample + i < out.length; i += 1) {
    const t = i / SAMPLE_RATE;
    const env = Math.exp(-t * 5.5) * Math.min(1, t * 200);
    const body = Math.sin(2 * Math.PI * freq * t) * 0.7 + Math.sin(2 * Math.PI * freq * 2 * t) * 0.18;
    out[startSample + i] += body * env * gain;
  }
}

// 4. Victory sting — rising major arpeggio.
{
  const n = seconds(0.9);
  const out = new Array(n).fill(0);
  const notes = [523.25, 659.25, 783.99, 1046.5]; // C5 E5 G5 C6
  notes.forEach((freq, index) => tone(out, seconds(index * 0.14), freq, 0.55, 0.5));
  writeWav("victory.wav", out);
}

// 5. Defeat sting — drooping minor pair.
{
  const n = seconds(0.9);
  const out = new Array(n).fill(0);
  tone(out, 0, 392.0, 0.6, 0.5);        // G4
  tone(out, seconds(0.22), 311.13, 0.6, 0.5); // Eb4
  tone(out, seconds(0.44), 233.08, 0.42, 0.45); // Bb3
  writeWav("defeat.wav", out);
}
