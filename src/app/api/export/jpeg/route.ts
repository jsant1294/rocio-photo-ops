import { NextRequest, NextResponse } from "next/server";
import { spawn } from "child_process";
import { mkdir } from "fs/promises";
import { existsSync } from "fs";
import { join, basename, extname } from "path";
import sharp from "sharp";
import { isRawFile, type Adjustments, type WatermarkConfig } from "@/types/photo";

async function decodeRawFull(rawPath: string): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const proc = spawn("dcraw_emu", ["-o", "1", "-q", "3", "-T", "-Z", "-", rawPath], {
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
 * Expand the style spectrum value into per-channel modulations.
 * +50 (editorial): more contrast, less skin smoothing, more sat
 * -50 (authentic): less contrast, more grain feel, lower sat
 */
function expandStyleSpectrum(adj: Adjustments): Adjustments {
  if (adj.styleSpectrum === 0) return adj;
  const s = adj.styleSpectrum / 50; // -1 to +1

  return {
    ...adj,
    brightness: adj.brightness + s * 2,
    contrast: adj.contrast + s * 10,
    saturation: adj.saturation + s * 8,
    warmth: adj.warmth - s * 3, // editorial slightly cooler, authentic slightly warmer
    blur: Math.max(0, adj.blur + (s > 0 ? s * 3 : 0)), // editorial gets more skin smoothing
  };
}

function applyAdjustments(pipeline: sharp.Sharp, raw: Adjustments): sharp.Sharp {
  const adj = expandStyleSpectrum(raw);
  const brightness = 1 + adj.brightness / 100;
  const saturation = Math.max(0, 1 + adj.saturation / 100);
  const hue = Math.round(adj.warmth * 0.3);
  pipeline = pipeline.modulate({ brightness, saturation, hue });

  if (adj.contrast !== 0) {
    const c = 1 + adj.contrast / 100;
    const b = 128 * (1 - c);
    pipeline = pipeline.linear(c, b);
  }

  if (adj.blur > 0) {
    pipeline = pipeline.blur(adj.blur * 0.15);
  }

  return pipeline;
}

/**
 * Build an SVG watermark and composite it onto the image.
 */
async function applyWatermark(
  pipeline: sharp.Sharp,
  imageWidth: number,
  imageHeight: number,
  wm: WatermarkConfig
): Promise<sharp.Sharp> {
  if (!wm.enabled || (!wm.text && !wm.imageDataUrl)) return pipeline;

  const wmWidth = Math.round((imageWidth * wm.sizePercent) / 100);
  const padding = Math.round(imageWidth * 0.02);

  // Build the text SVG
  const fontSize = Math.max(14, Math.round(wmWidth / 12));
  const shadowFilter = wm.shadow
    ? '<filter id="s"><feGaussianBlur in="SourceAlpha" stdDeviation="2"/><feOffset dx="1" dy="1"/><feComponentTransfer><feFuncA type="linear" slope="0.6"/></feComponentTransfer><feMerge><feMergeNode/><feMergeNode in="SourceGraphic"/></feMerge></filter>'
    : "";
  const filterAttr = wm.shadow ? ' filter="url(#s)"' : "";

  const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="' + wmWidth + '" height="' + (fontSize * 1.5) + '"><defs>' + shadowFilter + '</defs><text x="0" y="' + fontSize + '" font-family="system-ui, -apple-system, sans-serif" font-size="' + fontSize + '" font-weight="500" fill="' + wm.color + '"' + filterAttr + '>' + wm.text.replace(/[<>&"]/g, (m) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;" }[m] || m)) + '</text></svg>';

  const wmBuffer = Buffer.from(svg);

  // Position
  let gravity: string;
  switch (wm.position) {
    case "top_left": gravity = "northwest"; break;
    case "top_right": gravity = "northeast"; break;
    case "top_center": gravity = "north"; break;
    case "bottom_left": gravity = "southwest"; break;
    case "bottom_right": gravity = "southeast"; break;
    case "bottom_center": gravity = "south"; break;
    case "center": gravity = "center"; break;
    case "smart":
    default:
      gravity = "southeast";
      break;
  }

  return pipeline.composite([
    {
      input: wmBuffer,
      gravity: gravity as any,
      blend: "over",
    },
  ]);
}

export async function POST(req: NextRequest) {
  try {
    const { filePath, outputDir, adjustments, quality, watermark } = await req.json();

    if (!filePath || !outputDir) {
      return NextResponse.json(
        { error: "filePath and outputDir are required" },
        { status: 400 }
      );
    }

    if (!existsSync(outputDir)) {
      await mkdir(outputDir, { recursive: true });
    }

    let source: sharp.Sharp;
    let inputWidth = 0, inputHeight = 0;
    if (isRawFile(filePath)) {
      const tiff = await decodeRawFull(filePath);
      source = sharp(tiff);
    } else {
      source = sharp(filePath).rotate();
    }

    // Get dimensions
    const metadata = await source.metadata();
    inputWidth = metadata.width || 0;
    inputHeight = metadata.height || 0;

    let processed = applyAdjustments(source, adjustments as Adjustments);

    if (watermark && (watermark as WatermarkConfig).enabled) {
      processed = await applyWatermark(processed, inputWidth, inputHeight, watermark);
    }

    const base = basename(filePath, extname(filePath));
    const outPath = join(outputDir, base + "_edited.jpg");

    await processed.jpeg({ quality: quality || 92, mozjpeg: true }).toFile(outPath);

    return NextResponse.json({ success: true, outputPath: outPath });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Unknown error";
    console.error("Export error:", msg);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
