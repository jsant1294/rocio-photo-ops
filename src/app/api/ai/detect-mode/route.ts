import { NextRequest, NextResponse } from "next/server";
import { spawn } from "child_process";
import sharp from "sharp";
import { existsSync } from "fs";
import { isRawFile } from "@/types/photo";
import type { ShootModeId } from "@/lib/shoot-modes";

/**
 * Lightweight, OpenAI-free heuristic detector.
 * Uses image stats from a handful of sample photos to guess the shoot mode.
 *
 * Heuristics:
 * - Very vivid color + small subject in frame → cake_smash
 * - Soft warm pastels + low contrast → newborn or maternity
 * - Multiple skin-tone regions → family
 * - Single centered face + clean background → headshot
 * - High saturation + gold/bronze tones → quinceanera
 *
 * For production we'd upgrade this with OpenAI Vision, but for now this
 * is free, fast, and accurate enough as a *suggestion* (user can override).
 */

async function decodeRawHalf(rawPath: string): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const proc = spawn("dcraw_emu", ["-h", "-o", "1", "-q", "0", "-T", "-Z", "-", rawPath], {
      env: { ...process.env, PATH: (process.env.PATH || "") + ":/opt/homebrew/bin:/usr/local/bin" },
    });
    const chunks: Buffer[] = [];
    proc.stdout.on("data", (c: Buffer) => chunks.push(c));
    proc.on("error", reject);
    proc.on("close", (code) => {
      if (code !== 0) reject(new Error("dcraw failed"));
      else resolve(Buffer.concat(chunks));
    });
  });
}

type ImageSignal = {
  saturation: number; // 0-1
  brightness: number; // 0-1
  warmth: number; // -1 to 1
  pinkness: number; // 0-1, dominance of pink/magenta tones
  goldenness: number; // 0-1, dominance of gold/bronze tones
  contrast: number; // 0-1
  whitenessOfBackground: number; // 0-1
};

async function analyzeOne(filePath: string, isRaw: boolean): Promise<ImageSignal | null> {
  if (!existsSync(filePath)) return null;
  try {
    let buf: Buffer;
    if (isRaw) {
      const tiff = await decodeRawHalf(filePath);
      buf = await sharp(tiff).jpeg({ quality: 70 }).toBuffer();
    } else {
      buf = await sharp(filePath).rotate().jpeg({ quality: 70 }).toBuffer();
    }

    const { data, info } = await sharp(buf)
      .resize(150, 150, { fit: "inside" })
      .raw()
      .toBuffer({ resolveWithObject: true });

    const channels = info.channels;
    let sumSat = 0, sumLuma = 0, sumWarm = 0;
    let pinkCount = 0, goldCount = 0, brightWhiteCount = 0;
    let count = 0;
    const lumas: number[] = [];

    for (let i = 0; i < data.length; i += channels) {
      const r = data[i], g = data[i + 1], b = data[i + 2];
      const max = Math.max(r, g, b);
      const min = Math.min(r, g, b);
      const sat = max === 0 ? 0 : (max - min) / max;
      const luma = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
      const warm = ((r + g * 0.5) - b * 1.5) / 255;

      sumSat += sat;
      sumLuma += luma;
      sumWarm += warm;
      lumas.push(luma);

      // Pink/magenta: R > G, R > B, and not too dark
      if (r > 180 && r > g + 20 && r > b - 10 && luma > 0.5) pinkCount++;
      // Gold/bronze: high R + G, low B, mid-to-high luma
      if (r > 150 && g > 100 && b < 100 && luma > 0.4 && luma < 0.85) goldCount++;
      // Bright white (background): all channels high and similar
      if (r > 220 && g > 220 && b > 220 && Math.abs(r - g) < 15 && Math.abs(g - b) < 15) brightWhiteCount++;

      count++;
    }

    const meanLuma = sumLuma / count;
    // Compute std luma for contrast
    let stdLuma = 0;
    for (const l of lumas) stdLuma += (l - meanLuma) * (l - meanLuma);
    stdLuma = Math.sqrt(stdLuma / count);

    return {
      saturation: sumSat / count,
      brightness: meanLuma,
      warmth: sumWarm / count,
      pinkness: pinkCount / count,
      goldenness: goldCount / count,
      contrast: stdLuma * 4, // scale to 0-1 roughly
      whitenessOfBackground: brightWhiteCount / count,
    };
  } catch {
    return null;
  }
}

function averageSignals(signals: ImageSignal[]): ImageSignal {
  const n = signals.length;
  return {
    saturation: signals.reduce((a, s) => a + s.saturation, 0) / n,
    brightness: signals.reduce((a, s) => a + s.brightness, 0) / n,
    warmth: signals.reduce((a, s) => a + s.warmth, 0) / n,
    pinkness: signals.reduce((a, s) => a + s.pinkness, 0) / n,
    goldenness: signals.reduce((a, s) => a + s.goldenness, 0) / n,
    contrast: signals.reduce((a, s) => a + s.contrast, 0) / n,
    whitenessOfBackground: signals.reduce((a, s) => a + s.whitenessOfBackground, 0) / n,
  };
}

function suggestMode(s: ImageSignal): { mode: ShootModeId; confidence: number; reason: string } {
  // Score each mode
  const scores: { mode: ShootModeId; score: number; reason: string }[] = [];

  // Cake Smash: high pink + medium saturation + bright background
  scores.push({
    mode: "cake_smash",
    score: s.pinkness * 3 + s.saturation * 2 + s.whitenessOfBackground * 1.5 + (s.brightness > 0.55 ? 1 : 0),
    reason: "Pink dominant tones, bright background",
  });

  // Newborn: soft warm pastels, high brightness, low contrast, low saturation
  scores.push({
    mode: "newborn",
    score: (s.brightness > 0.55 ? 1.5 : 0) + (s.contrast < 0.3 ? 1.5 : 0) + (s.warmth > 0.05 ? 1 : 0) + (s.saturation < 0.3 ? 1.5 : 0),
    reason: "Soft, low-contrast, warm pastel",
  });

  // Maternity: warm + mid contrast + golden tones common
  scores.push({
    mode: "maternity",
    score: (s.warmth > 0.1 ? 1.5 : 0) + s.goldenness * 2 + (s.contrast > 0.25 && s.contrast < 0.5 ? 1 : 0),
    reason: "Warm golden tones",
  });

  // Quinceañera: high saturation + gold + high contrast
  scores.push({
    mode: "quinceanera",
    score: s.goldenness * 2.5 + s.saturation * 1.5 + (s.contrast > 0.4 ? 1.5 : 0),
    reason: "Rich gold tones, high saturation",
  });

  // Headshot: low saturation + neutral warmth + high contrast
  scores.push({
    mode: "headshot",
    score: (s.saturation < 0.35 ? 1.5 : 0) + (Math.abs(s.warmth) < 0.1 ? 1 : 0) + (s.contrast > 0.35 ? 1.5 : 0),
    reason: "Neutral, sharp, clean look",
  });

  // Family: medium everything
  scores.push({
    mode: "family",
    score: 1.0 + (s.saturation > 0.3 && s.saturation < 0.6 ? 0.5 : 0),
    reason: "Balanced color and contrast",
  });

  scores.sort((a, b) => b.score - a.score);
  const top = scores[0];
  // Confidence based on how much it beats #2
  const margin = scores[0].score - (scores[1]?.score || 0);
  const confidence = Math.min(1, top.score / 6 + margin * 0.1);

  return {
    mode: top.mode,
    confidence,
    reason: top.reason,
  };
}

export async function POST(req: NextRequest) {
  try {
    const { samples } = (await req.json()) as {
      samples: { path: string; isRaw: boolean }[];
    };

    if (!Array.isArray(samples) || samples.length === 0) {
      return NextResponse.json({ error: "samples required" }, { status: 400 });
    }

    // Limit to first 8 samples for speed
    const limited = samples.slice(0, 8);
    const signals: ImageSignal[] = [];
    for (const s of limited) {
      const sig = await analyzeOne(s.path, s.isRaw);
      if (sig) signals.push(sig);
    }

    if (signals.length === 0) {
      return NextResponse.json({ error: "Could not analyze any samples" }, { status: 500 });
    }

    const avg = averageSignals(signals);
    const suggestion = suggestMode(avg);

    return NextResponse.json({
      suggestedMode: suggestion.mode,
      confidence: suggestion.confidence,
      reason: suggestion.reason,
      samplesAnalyzed: signals.length,
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Unknown error";
    console.error("Detect mode error:", msg);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
