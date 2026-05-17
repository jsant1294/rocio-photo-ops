import { NextRequest, NextResponse } from "next/server";
import { spawn } from "child_process";
import { readFile, mkdir, stat } from "fs/promises";
import { existsSync } from "fs";
import { join, basename, extname } from "path";
import { tmpdir } from "os";
import { createHash } from "crypto";
import sharp from "sharp";
import { isRawFile } from "@/types/photo";

// Cache directory for decoded previews so we don't re-decode every time.
const CACHE_DIR = join(tmpdir(), "rocio-photo-ops-cache");

async function ensureCacheDir() {
  if (!existsSync(CACHE_DIR)) {
    await mkdir(CACHE_DIR, { recursive: true });
  }
}

function cacheKey(filePath: string, size: string): string {
  const hash = createHash("md5").update(filePath + ":" + size).digest("hex");
  return join(CACHE_DIR, hash + ".jpg");
}

/**
 * Decode a RAW file to a JPEG buffer using libraw's dcraw_emu.
 * For preview speed, we use:
 *   -h    half-size (much faster, plenty for screen preview)
 *   -T    output TIFF (then we convert to JPEG via sharp)
 *   -o 1  sRGB output
 *   -q 0  linear interpolation (fastest)
 * For final export we'd use full size + better interpolation.
 */
async function decodeRaw(rawPath: string, halfSize: boolean): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const args = [
      "-o", "1",   // sRGB
      "-q", halfSize ? "0" : "3", // interp quality (0=fast, 3=AHD)
      "-T",        // output TIFF (we'll convert to JPEG)
      "-Z", "-",   // output to stdout
    ];
    if (halfSize) args.unshift("-h");
    args.push(rawPath);

    const proc = spawn("dcraw_emu", args, {
      env: { ...process.env, PATH: (process.env.PATH || "") + ":/opt/homebrew/bin:/usr/local/bin" },
    });

    const chunks: Buffer[] = [];
    const errChunks: Buffer[] = [];
    proc.stdout.on("data", (c: Buffer) => chunks.push(c));
    proc.stderr.on("data", (c: Buffer) => errChunks.push(c));
    proc.on("error", (err) => reject(err));
    proc.on("close", (code) => {
      if (code !== 0) {
        const errMsg = Buffer.concat(errChunks).toString();
        reject(new Error("dcraw_emu failed: " + errMsg));
        return;
      }
      resolve(Buffer.concat(chunks));
    });
  });
}

export async function POST(req: NextRequest) {
  try {
    const { filePath, size } = await req.json();
    if (!filePath) {
      return NextResponse.json({ error: "filePath required" }, { status: 400 });
    }

    await ensureCacheDir();
    const targetSize = size === "thumbnail" ? "thumbnail" : "preview";
    const cached = cacheKey(filePath, targetSize);

    // Serve from cache if it exists and is newer than the source.
    if (existsSync(cached)) {
      const [cachedStat, srcStat] = await Promise.all([
        stat(cached),
        stat(filePath),
      ]);
      if (cachedStat.mtimeMs >= srcStat.mtimeMs) {
        const buf = await readFile(cached);
        return new NextResponse(new Uint8Array(buf), {
          headers: {
            "Content-Type": "image/jpeg",
            "Cache-Control": "public, max-age=3600",
          },
        });
      }
    }

    let jpegBuffer: Buffer;

    if (isRawFile(filePath)) {
      // Decode via libraw — half size for preview, half size for thumbnail (we'll resize after).
      const tiff = await decodeRaw(filePath, true);
      const maxDim = targetSize === "thumbnail" ? 400 : 2000;
      jpegBuffer = await sharp(tiff)
        .resize(maxDim, maxDim, { fit: "inside", withoutEnlargement: true })
        .jpeg({ quality: targetSize === "thumbnail" ? 75 : 88, mozjpeg: true })
        .toBuffer();
    } else {
      // Regular image — just resize.
      const maxDim = targetSize === "thumbnail" ? 400 : 2000;
      jpegBuffer = await sharp(filePath)
        .rotate() // honors EXIF orientation
        .resize(maxDim, maxDim, { fit: "inside", withoutEnlargement: true })
        .jpeg({ quality: targetSize === "thumbnail" ? 75 : 88, mozjpeg: true })
        .toBuffer();
    }

    // Write to cache for next time.
    await sharp(jpegBuffer).toFile(cached);

    return new NextResponse(new Uint8Array(jpegBuffer), {
      headers: {
        "Content-Type": "image/jpeg",
        "Cache-Control": "public, max-age=3600",
      },
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Unknown error";
    console.error("Decode error:", msg);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

// Allow GET for easy <img src> usage with query params.
export async function GET(req: NextRequest) {
  const url = new URL(req.url);
  const filePath = url.searchParams.get("path");
  const size = url.searchParams.get("size") || "preview";
  if (!filePath) {
    return NextResponse.json({ error: "path required" }, { status: 400 });
  }
  // Re-use POST logic via a fake request
  const fakeReq = new Request(req.url, {
    method: "POST",
    body: JSON.stringify({ filePath, size }),
    headers: { "Content-Type": "application/json" },
  });
  return POST(fakeReq as NextRequest);
}
