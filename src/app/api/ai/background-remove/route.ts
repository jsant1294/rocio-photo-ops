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

const CACHE = join(tmpdir(), "rocio-bg-cache");
async function ensureCache() { if (!existsSync(CACHE)) await mkdir(CACHE, { recursive: true }); }
function cacheKey(p: string) { return join(CACHE, createHash("md5").update(p).digest("hex") + ".png"); }

async function decodeRaw(p: string): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const proc = spawn("dcraw_emu", ["-h", "-o", "1", "-q", "0", "-T", "-Z", "-", p], {
      env: { ...process.env, PATH: (process.env.PATH || "") + ":/opt/homebrew/bin:/usr/local/bin" },
    });
    const c: Buffer[] = []; const e: Buffer[] = [];
    proc.stdout.on("data", (x: Buffer) => c.push(x));
    proc.stderr.on("data", (x: Buffer) => e.push(x));
    proc.on("error", reject);
    proc.on("close", (code) => code !== 0 ? reject(new Error("dcraw failed")) : resolve(Buffer.concat(c)));
  });
}

export async function POST(req: NextRequest) {
  try {
    const token = process.env.REPLICATE_API_TOKEN;
    if (!token) return NextResponse.json({ error: "REPLICATE_API_TOKEN not configured" }, { status: 500 });
    const { filePath } = await req.json();
    if (!filePath) return NextResponse.json({ error: "filePath required" }, { status: 400 });

    await ensureCache();
    const cached = cacheKey(filePath);
    if (existsSync(cached)) {
      const buf = await readFile(cached);
      return NextResponse.json({ dataUrl: "data:image/png;base64," + buf.toString("base64"), cached: true });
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
    // BiRefNet — high quality background removal
    const output = await replicate.run(
      "men1scus/birefnet:f74986db0355b58403ed20963af156525e2891ea3c2d499bfac610e01c1e9be1" as `${string}/${string}:${string}`,
      { input: { image: dataUri, resolution: "1024x1024" } }
    );

    let resultUrl: string;
    if (typeof output === "string") resultUrl = output;
    else if (Array.isArray(output) && typeof output[0] === "string") resultUrl = output[0];
    else if (output && typeof (output as { url?: () => unknown }).url === "function") {
      resultUrl = String((output as { url: () => unknown }).url());
    } else throw new Error("Unexpected output: " + JSON.stringify(output).slice(0, 200));

    const resp = await fetch(resultUrl);
    if (!resp.ok) throw new Error("Fetch failed: " + resp.status);
    const buf = Buffer.from(await resp.arrayBuffer());
    await writeFile(cached, new Uint8Array(buf));

    return NextResponse.json({ dataUrl: "data:image/png;base64," + buf.toString("base64"), cached: false });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
