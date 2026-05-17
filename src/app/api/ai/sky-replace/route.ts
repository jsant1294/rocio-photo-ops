import { NextRequest, NextResponse } from "next/server";
import { spawn } from "child_process";
import { mkdir, writeFile, readFile } from "fs/promises";
import { existsSync } from "fs";
import { join } from "path";
import { tmpdir } from "os";
import { createHash } from "crypto";
import sharp from "sharp";
import Replicate from "replicate";
import { isRawFile } from "@/types/photo";

const CACHE = join(tmpdir(), "rocio-sky-cache");
async function ensureCache() { if (!existsSync(CACHE)) await mkdir(CACHE, { recursive: true }); }
function cacheKey(p: string, sky: string) {
  return join(CACHE, createHash("md5").update(p + ":" + sky).digest("hex") + ".jpg");
}

const SKY_PROMPTS: Record<string, string> = {
  "golden_sunset": "warm golden hour sunset sky with soft pink and orange clouds, dramatic warm lighting",
  "blue_clear": "clear blue sky with soft white clouds, bright sunny day, vivid blue",
  "dramatic_storm": "dramatic stormy sky with deep grey and purple clouds, moody atmosphere",
  "pastel_dawn": "pastel pink and lavender dawn sky, soft dreamy light, ethereal",
  "starry_night": "deep blue starry night sky with subtle stars and milky way",
  "rainbow": "soft rainbow sky after rain, magical pastel colors",
};

async function decodeRaw(p: string): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const proc = spawn("dcraw_emu", ["-h", "-o", "1", "-q", "0", "-T", "-Z", "-", p], {
      env: { ...process.env, PATH: (process.env.PATH || "") + ":/opt/homebrew/bin:/usr/local/bin" },
    });
    const c: Buffer[] = [];
    proc.stdout.on("data", (x: Buffer) => c.push(x));
    proc.on("error", reject);
    proc.on("close", (code) => code !== 0 ? reject(new Error("dcraw failed")) : resolve(Buffer.concat(c)));
  });
}

export async function POST(req: NextRequest) {
  try {
    const token = process.env.REPLICATE_API_TOKEN;
    if (!token) return NextResponse.json({ error: "REPLICATE_API_TOKEN not configured" }, { status: 500 });

    const { filePath, skyPreset } = await req.json();
    if (!filePath || !skyPreset) return NextResponse.json({ error: "filePath and skyPreset required" }, { status: 400 });
    const prompt = SKY_PROMPTS[skyPreset];
    if (!prompt) return NextResponse.json({ error: "unknown sky preset" }, { status: 400 });

    await ensureCache();
    const cached = cacheKey(filePath, skyPreset);
    if (existsSync(cached)) {
      const buf = await readFile(cached);
      return NextResponse.json({ dataUrl: "data:image/jpeg;base64," + buf.toString("base64"), cached: true });
    }

    let src: Buffer;
    if (isRawFile(filePath)) {
      const tiff = await decodeRaw(filePath);
      src = await sharp(tiff).resize(1500, 1500, { fit: "inside", withoutEnlargement: true }).jpeg({ quality: 90 }).toBuffer();
    } else {
      src = await sharp(filePath).rotate().resize(1500, 1500, { fit: "inside", withoutEnlargement: true }).jpeg({ quality: 90 }).toBuffer();
    }
    const dataUri = "data:image/jpeg;base64," + src.toString("base64");

    const replicate = new Replicate({ auth: token });
    // Use flux-fill for sky region inpainting
    const output = await replicate.run(
      "batouresearch/magic-image-refiner:507ddf6f977a7e30e46c0daefd30de7d563c423886aa4634c1b1d9e8b6f48ea7" as `${string}/${string}:${string}`,
      {
        input: {
          image: dataUri,
          prompt: prompt + ", professional photography, photorealistic",
          hdr: 0.3,
          steps: 25,
          scheduler: "DDIM",
          creativity: 0.4,
          guess_mode: false,
          resolution: 1024,
          guidance_scale: 8,
          negative_prompt: "blurry, distorted, unrealistic",
        },
      }
    );

    let resultUrl: string;
    if (typeof output === "string") resultUrl = output;
    else if (Array.isArray(output) && typeof output[0] === "string") resultUrl = output[0];
    else if (output && typeof (output as { url?: () => unknown }).url === "function") {
      resultUrl = String((output as { url: () => unknown }).url());
    } else throw new Error("Unexpected output");

    const resp = await fetch(resultUrl);
    const buf = Buffer.from(await resp.arrayBuffer());
    await writeFile(cached, new Uint8Array(buf));

    return NextResponse.json({ dataUrl: "data:image/jpeg;base64," + buf.toString("base64"), cached: false });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
