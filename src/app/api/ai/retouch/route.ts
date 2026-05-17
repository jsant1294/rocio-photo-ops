import { NextRequest, NextResponse } from "next/server";
import { spawn } from "child_process";
import { mkdir, writeFile, readFile } from "fs/promises";
import { existsSync } from "fs";
import { join, basename, extname } from "path";
import { tmpdir } from "os";
import { createHash } from "crypto";
import sharp from "sharp";
import Replicate from "replicate";
import { isRawFile, type RetouchIntensity } from "@/types/photo";

const RETOUCH_CACHE = join(tmpdir(), "rocio-photo-ops-retouch");

async function ensureCacheDir() {
  if (!existsSync(RETOUCH_CACHE)) {
    await mkdir(RETOUCH_CACHE, { recursive: true });
  }
}

function cacheKey(filePath: string, intensity: string): string {
  const hash = createHash("md5").update(filePath + ":" + intensity).digest("hex");
  return join(RETOUCH_CACHE, hash + ".jpg");
}

async function decodeRaw(rawPath: string): Promise<Buffer> {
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

// Model versions pinned for stability
const MODELS = {
  gentle: {
    // CodeFormer with low fidelity weight for subtle results
    id: "sczhou/codeformer:cc4956dd26fa5a7185d5660cc2100fde1e7f9747f8d8c2a35a32d6cd97ec0d92" as const,
    input: (imageDataUri: string) => ({
      image: imageDataUri,
      codeformer_fidelity: 0.8, // higher = more like original
      background_enhance: true,
      face_upsample: false,
      upscale: 1,
    }),
    name: "CodeFormer (Gentle)",
  },
  standard: {
    // GFPGAN - the workhorse for face restoration
    id: "tencentarc/gfpgan:0fbacf7afc6c144e5be9767cff80f25aff23e52b0708f17e20f9879b2f21516c" as const,
    input: (imageDataUri: string) => ({
      img: imageDataUri,
      version: "v1.4",
      scale: 1,
    }),
    name: "GFPGAN v1.4",
  },
  strong: {
    // CodeFormer with stronger restoration + upscale
    id: "sczhou/codeformer:cc4956dd26fa5a7185d5660cc2100fde1e7f9747f8d8c2a35a32d6cd97ec0d92" as const,
    input: (imageDataUri: string) => ({
      image: imageDataUri,
      codeformer_fidelity: 0.5, // lower = more restoration
      background_enhance: true,
      face_upsample: true,
      upscale: 2,
    }),
    name: "CodeFormer (Strong)",
  },
};

export async function POST(req: NextRequest) {
  try {
    const apiToken = process.env.REPLICATE_API_TOKEN;
    if (!apiToken) {
      return NextResponse.json(
        {
          error:
            "REPLICATE_API_TOKEN not configured. Add it to .env.local in the project root.",
        },
        { status: 500 }
      );
    }

    const { filePath, intensity } = (await req.json()) as {
      filePath: string;
      intensity: RetouchIntensity;
    };

    if (!filePath) {
      return NextResponse.json({ error: "filePath required" }, { status: 400 });
    }

    const safeIntensity: RetouchIntensity = intensity || "standard";
    await ensureCacheDir();
    const cached = cacheKey(filePath, safeIntensity);

    // Serve from cache if exists
    if (existsSync(cached)) {
      const buf = await readFile(cached);
      const base64 = buf.toString("base64");
      return NextResponse.json({
        retouchedDataUrl: "data:image/jpeg;base64," + base64,
        modelUsed: MODELS[safeIntensity].name,
        intensity: safeIntensity,
        cached: true,
      });
    }

    // Decode source to JPEG buffer (max 1500px for API speed + cost)
    let sourceBuffer: Buffer;
    if (isRawFile(filePath)) {
      const tiff = await decodeRaw(filePath);
      sourceBuffer = await sharp(tiff)
        .resize(1500, 1500, { fit: "inside", withoutEnlargement: true })
        .jpeg({ quality: 90 })
        .toBuffer();
    } else {
      sourceBuffer = await sharp(filePath)
        .rotate()
        .resize(1500, 1500, { fit: "inside", withoutEnlargement: true })
        .jpeg({ quality: 90 })
        .toBuffer();
    }

    const dataUri = "data:image/jpeg;base64," + sourceBuffer.toString("base64");

    const replicate = new Replicate({ auth: apiToken });
    const model = MODELS[safeIntensity];

    const output = await replicate.run(model.id, { input: model.input(dataUri) });

    // Output is either a URL string or a ReadableStream / file-like
    let resultUrl: string;
    if (typeof output === "string") {
      resultUrl = output;
    } else if (Array.isArray(output) && typeof output[0] === "string") {
      resultUrl = output[0];
    } else if (output && typeof (output as any).url === "function") {
      // Replicate v1.x returns file objects with .url()
      resultUrl = (output as any).url().toString();
    } else {
      throw new Error("Unexpected Replicate output format: " + JSON.stringify(output).slice(0, 200));
    }

    // Fetch the result and cache it
    const resp = await fetch(resultUrl);
    if (!resp.ok) throw new Error("Failed to fetch retouched image: " + resp.status);
    const resultBuffer = Buffer.from(await resp.arrayBuffer());

    await writeFile(cached, new Uint8Array(resultBuffer));

    const base64Result = resultBuffer.toString("base64");
    return NextResponse.json({
      retouchedDataUrl: "data:image/jpeg;base64," + base64Result,
      modelUsed: model.name,
      intensity: safeIntensity,
      cached: false,
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Unknown error";
    console.error("Retouch error:", msg);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
