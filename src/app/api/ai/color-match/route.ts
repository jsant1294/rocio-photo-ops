import { NextRequest, NextResponse } from "next/server";
import { spawn } from "child_process";
import sharp from "sharp";
import { existsSync } from "fs";
import { isRawFile, type Adjustments } from "@/types/photo";

/**
 * Color Match using statistical color transfer in LAB-like space.
 * Computes the mean + std-dev of the reference image's channels,
 * then derives Adjustments (warmth, contrast, saturation, brightness)
 * that would shift any photo's stats toward the reference's stats.
 *
 * This gives Rocio a one-click "match this reference" feature for
 * grading an entire shoot to one hero shot.
 */

async function decodeRawHalf(rawPath: string): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const proc = spawn("dcraw_emu", ["-h", "-o", "1", "-q", "0", "-T", "-Z", "-", rawPath], {
      env: { ...process.env, PATH: (process.env.PATH || "") + ":/opt/homebrew/bin:/usr/local/bin" },
    });
    const chunks: Buffer[] = [];
    const errChunks: Buffer[] = [];
    proc.stdout.on("data", (c: Buffer) => chunks.push(c));
    proc.stderr.on("data", (c: Buffer) => errChunks.push(c));
    proc.on("error", reject);
    proc.on("close", (code) => {
      if (code !== 0) reject(new Error("dcraw failed: " + Buffer.concat(errChunks).toString()));
      else resolve(Buffer.concat(chunks));
    });
  });
}

type ImageStats = {
  // RGB channel means (0-255)
  meanR: number;
  meanG: number;
  meanB: number;
  // Channel standard deviations
  stdR: number;
  stdG: number;
  stdB: number;
  // Derived perceptual stats
  meanLuma: number;
  stdLuma: number;
  meanSaturation: number; // 0-1
  // Warmth indicator: how much R+Y dominates over B
  warmthIndex: number; // -1 (cool) to +1 (warm)
};

async function computeStats(filePath: string, isRaw: boolean): Promise<ImageStats> {
  let buffer: Buffer;
  if (isRaw) {
    const tiff = await decodeRawHalf(filePath);
    buffer = await sharp(tiff).jpeg({ quality: 75 }).toBuffer();
  } else {
    buffer = await sharp(filePath).rotate().jpeg({ quality: 75 }).toBuffer();
  }

  // Downsample for stats (200px on long edge is plenty)
  const { data, info } = await sharp(buffer)
    .resize(200, 200, { fit: "inside" })
    .raw()
    .toBuffer({ resolveWithObject: true });

  const channels = info.channels;
  let sumR = 0, sumG = 0, sumB = 0;
  let sumR2 = 0, sumG2 = 0, sumB2 = 0;
  let sumLuma = 0, sumLuma2 = 0;
  let sumSat = 0;
  let count = 0;

  for (let i = 0; i < data.length; i += channels) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    sumR += r; sumG += g; sumB += b;
    sumR2 += r * r; sumG2 += g * g; sumB2 += b * b;

    // Luma (perceptual brightness)
    const luma = 0.299 * r + 0.587 * g + 0.114 * b;
    sumLuma += luma;
    sumLuma2 += luma * luma;

    // Saturation = (max - min) / max
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    const sat = max === 0 ? 0 : (max - min) / max;
    sumSat += sat;

    count++;
  }

  const meanR = sumR / count;
  const meanG = sumG / count;
  const meanB = sumB / count;
  const stdR = Math.sqrt(Math.max(0, sumR2 / count - meanR * meanR));
  const stdG = Math.sqrt(Math.max(0, sumG2 / count - meanG * meanG));
  const stdB = Math.sqrt(Math.max(0, sumB2 / count - meanB * meanB));
  const meanLuma = sumLuma / count;
  const stdLuma = Math.sqrt(Math.max(0, sumLuma2 / count - meanLuma * meanLuma));
  const meanSat = sumSat / count;
  // Warmth: how much R + half-G dominates over B
  const warmthIndex = ((meanR + meanG * 0.5) - meanB * 1.5) / 255;

  return {
    meanR, meanG, meanB,
    stdR, stdG, stdB,
    meanLuma, stdLuma,
    meanSaturation: meanSat,
    warmthIndex,
  };
}

/**
 * Derive Adjustments that would shift `source` stats toward `target` stats.
 */
function derivAdjustments(source: ImageStats, target: ImageStats): Adjustments {
  // Brightness: shift luma toward target
  const lumaDelta = (target.meanLuma - source.meanLuma) / 255 * 100;
  const brightness = Math.max(-50, Math.min(50, Math.round(lumaDelta * 0.7)));

  // Contrast: match std deviation
  let contrast = 0;
  if (source.stdLuma > 0) {
    const stdRatio = target.stdLuma / source.stdLuma;
    contrast = Math.max(-50, Math.min(50, Math.round((stdRatio - 1) * 50)));
  }

  // Saturation: match mean sat
  const satDelta = (target.meanSaturation - source.meanSaturation) * 200;
  const saturation = Math.max(-100, Math.min(100, Math.round(satDelta)));

  // Warmth: match warmth index
  const warmthDelta = (target.warmthIndex - source.warmthIndex) * 80;
  const warmth = Math.max(-50, Math.min(50, Math.round(warmthDelta)));

  return {
    brightness,
    contrast,
    saturation,
    warmth,
    blur: 0,
    styleSpectrum: 0,
  };
}

export async function POST(req: NextRequest) {
  try {
    const { referencePath, referenceIsRaw, targetPath, targetIsRaw } =
      (await req.json()) as {
        referencePath: string;
        referenceIsRaw: boolean;
        targetPath: string;
        targetIsRaw: boolean;
      };

    if (!referencePath || !targetPath) {
      return NextResponse.json(
        { error: "referencePath and targetPath required" },
        { status: 400 }
      );
    }

    if (!existsSync(referencePath) || !existsSync(targetPath)) {
      return NextResponse.json({ error: "file not found" }, { status: 404 });
    }

    const [refStats, targetStats] = await Promise.all([
      computeStats(referencePath, referenceIsRaw),
      computeStats(targetPath, targetIsRaw),
    ]);

    const adjustments = derivAdjustments(targetStats, refStats);
    return NextResponse.json({ adjustments, referenceStats: refStats });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Unknown error";
    console.error("Color match error:", msg);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

// Batch endpoint: match many targets to one reference, return per-photo adjustments
export async function PUT(req: NextRequest) {
  try {
    const { referencePath, referenceIsRaw, targets } = (await req.json()) as {
      referencePath: string;
      referenceIsRaw: boolean;
      targets: { id: string; path: string; isRaw: boolean }[];
    };

    if (!referencePath || !Array.isArray(targets)) {
      return NextResponse.json({ error: "referencePath and targets required" }, { status: 400 });
    }

    const refStats = await computeStats(referencePath, referenceIsRaw);
    const results: Record<string, Adjustments> = {};

    for (const t of targets) {
      try {
        if (!existsSync(t.path)) continue;
        const stats = await computeStats(t.path, t.isRaw);
        results[t.id] = derivAdjustments(stats, refStats);
      } catch (err) {
        console.error("Failed to match " + t.path, err);
      }
    }

    return NextResponse.json({ results });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
