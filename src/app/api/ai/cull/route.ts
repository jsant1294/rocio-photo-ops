import { NextRequest, NextResponse } from "next/server";
import { spawn } from "child_process";
import sharp from "sharp";
import { existsSync } from "fs";
import { isRawFile, type CullReason, type CullStatus, type AiCullResult } from "@/types/photo";
import { getShootMode, type ShootModeId } from "@/lib/shoot-modes";

/**
 * Calculate Laplacian variance for sharpness detection.
 * Higher variance = sharper image. Below ~100 typically = soft focus.
 */
async function laplacianVariance(buffer: Buffer): Promise<number> {
  // Convert to grayscale, small size for speed (sharpness shows at any resolution)
  const { data, info } = await sharp(buffer)
    .resize(800, 800, { fit: "inside", withoutEnlargement: true })
    .greyscale()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const width = info.width;
  const height = info.height;
  const pixels = new Uint8Array(data);

  // Apply Laplacian kernel: center * 4, neighbors * -1
  let sum = 0;
  let sumSq = 0;
  let count = 0;

  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const i = y * width + x;
      const v =
        pixels[i] * 4 -
        pixels[i - 1] -
        pixels[i + 1] -
        pixels[i - width] -
        pixels[i + width];
      sum += v;
      sumSq += v * v;
      count++;
    }
  }

  const mean = sum / count;
  const variance = sumSq / count - mean * mean;
  return variance;
}

/**
 * Compute a 64-bit perceptual hash (dHash variant) for duplicate detection.
 * Returns a 16-char hex string. Two images are similar if their hashes
 * differ by less than ~10 bits.
 */
async function perceptualHash(buffer: Buffer): Promise<string> {
  // dHash: resize to 9x8, compare adjacent pixels horizontally
  const { data } = await sharp(buffer)
    .resize(9, 8, { fit: "fill" })
    .greyscale()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const pixels = new Uint8Array(data);
  let bits = "";
  for (let y = 0; y < 8; y++) {
    for (let x = 0; x < 8; x++) {
      const left = pixels[y * 9 + x];
      const right = pixels[y * 9 + x + 1];
      bits += left > right ? "1" : "0";
    }
  }
  // Convert 64 bits to 16 hex chars
  let hex = "";
  for (let i = 0; i < 64; i += 4) {
    hex += parseInt(bits.slice(i, i + 4), 2).toString(16);
  }
  return hex;
}

/**
 * Hamming distance between two hex hashes.
 */
function hashDistance(a: string, b: string): number {
  if (a.length !== b.length) return 64;
  let dist = 0;
  for (let i = 0; i < a.length; i++) {
    const xor = parseInt(a[i], 16) ^ parseInt(b[i], 16);
    // count bits set in xor
    let v = xor;
    while (v) {
      dist += v & 1;
      v >>= 1;
    }
  }
  return dist;
}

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

/**
 * Normalize raw sharpness variance to a 0-100 score.
 * Calibrated against typical portrait values:
 *   < 100 = blurry, 100-300 = soft, 300-800 = sharp, > 800 = very sharp
 */
function normalizeSharpness(variance: number): number {
  if (variance < 50) return Math.max(0, variance / 50 * 20); // 0-20
  if (variance < 200) return 20 + ((variance - 50) / 150) * 30; // 20-50
  if (variance < 500) return 50 + ((variance - 200) / 300) * 30; // 50-80
  return Math.min(100, 80 + ((variance - 500) / 500) * 20); // 80-100
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { photos, shootModeId, captureTimes } = body as {
      photos: { id: string; path: string; isRaw: boolean }[];
      shootModeId: ShootModeId;
      captureTimes: Record<string, number>; // photo id -> timestamp ms (from EXIF)
    };

    if (!Array.isArray(photos) || photos.length === 0) {
      return NextResponse.json({ error: "photos array required" }, { status: 400 });
    }

    const mode = getShootMode(shootModeId);
    const results: Record<string, AiCullResult> = {};
    const hashes: { id: string; hash: string; sharpness: number }[] = [];

    // Phase 1: analyze each photo individually
    for (const photo of photos) {
      try {
        if (!existsSync(photo.path)) continue;

        let buffer: Buffer;
        if (photo.isRaw) {
          const tiff = await decodeRawHalf(photo.path);
          buffer = await sharp(tiff).jpeg({ quality: 75 }).toBuffer();
        } else {
          buffer = await sharp(photo.path).rotate().jpeg({ quality: 75 }).toBuffer();
        }

        const variance = await laplacianVariance(buffer);
        const hash = await perceptualHash(buffer);
        const sharpness = normalizeSharpness(variance);

        hashes.push({ id: photo.id, hash, sharpness });

        // Build initial score based on sharpness alone (we'll layer on more below)
        const reasons: { code: CullReason; detail?: string }[] = [];

        if (sharpness < 30) {
          reasons.push({ code: "soft_focus", detail: "Variance " + variance.toFixed(0) });
        } else if (sharpness > 75) {
          reasons.push({ code: "good_sharpness" });
        }

        // Suggested status based on sharpness + mode weighting
        let score = sharpness;
        // If the mode cares deeply about sharpness, penalize soft shots more
        if (mode.cullPriorities.sharpness === 2 && sharpness < 40) {
          score = Math.max(0, score - 20);
        }

        let suggestedStatus: CullStatus = "unrated";
        if (score < 30) suggestedStatus = "reject";
        else if (score < 55) suggestedStatus = "maybe";
        else if (score >= 70) suggestedStatus = "keep";

        results[photo.id] = {
          score: Math.round(score),
          suggestedStatus,
          reasons,
          sharpness: Math.round(sharpness),
          eyesOpen: null, // not implemented yet — would need MediaPipe/face detection
          similarityHash: hash,
          burstGroupId: null,
        };
      } catch (err) {
        console.error("Cull error for " + photo.path, err);
      }
    }

    // Phase 2: duplicate detection (compare all hashes)
    const DUPLICATE_THRESHOLD = mode.cullPriorities.duplicateTolerance === "high" ? 4 : mode.cullPriorities.duplicateTolerance === "medium" ? 8 : 10;
    const duplicateMap: Record<string, string[]> = {};
    for (let i = 0; i < hashes.length; i++) {
      for (let j = i + 1; j < hashes.length; j++) {
        const dist = hashDistance(hashes[i].hash, hashes[j].hash);
        if (dist <= DUPLICATE_THRESHOLD) {
          (duplicateMap[hashes[i].id] = duplicateMap[hashes[i].id] || []).push(hashes[j].id);
          (duplicateMap[hashes[j].id] = duplicateMap[hashes[j].id] || []).push(hashes[i].id);
        }
      }
    }

    for (const id in duplicateMap) {
      const dups = duplicateMap[id];
      if (dups.length === 0) continue;
      const myResult = results[id];
      if (!myResult) continue;

      // Find the sharpest in the duplicate group
      const allInGroup = [id, ...dups];
      const sharpest = allInGroup
        .map((g) => ({ id: g, sharp: results[g]?.sharpness ?? 0 }))
        .sort((a, b) => b.sharp - a.sharp)[0];

      if (sharpest.id !== id) {
        // This is not the best of its duplicate set
        myResult.reasons.push({
          code: "near_duplicate",
          detail: dups.length + " similar shot" + (dups.length > 1 ? "s" : ""),
        });
        if (myResult.suggestedStatus === "keep") {
          myResult.suggestedStatus = "maybe";
          myResult.score = Math.max(40, myResult.score - 15);
        }
      } else if (dups.length >= 2) {
        // This is the sharpest of a multi-shot burst — mark it as best
        myResult.reasons.push({ code: "best_in_burst", detail: "Sharpest of " + (dups.length + 1) });
      }
    }

    // Phase 3: burst grouping by capture time
    if (captureTimes && Object.keys(captureTimes).length > 0) {
      const sortedByTime = Object.entries(captureTimes)
        .sort((a, b) => a[1] - b[1])
        .map(([id, t]) => ({ id, t }));

      let groupId = 0;
      let currentGroup: string[] = [];
      let lastTime = 0;
      const BURST_GAP_MS = 2000;

      const assignGroup = (members: string[]) => {
        if (members.length < 2) return;
        const gid = "burst_" + groupId;
        for (const m of members) {
          if (results[m]) results[m].burstGroupId = gid;
        }
        groupId++;
      };

      for (const { id, t } of sortedByTime) {
        if (t - lastTime < BURST_GAP_MS) {
          currentGroup.push(id);
        } else {
          assignGroup(currentGroup);
          currentGroup = [id];
        }
        lastTime = t;
      }
      assignGroup(currentGroup);
    }

    return NextResponse.json({ results });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Unknown error";
    console.error("Cull API error:", msg);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
