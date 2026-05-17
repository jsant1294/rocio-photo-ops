import { NextRequest, NextResponse } from "next/server";
import exifr from "exifr";
import type { PhotoMetadata } from "@/types/photo";

function formatShutter(exposureTime: number | undefined): string | undefined {
  if (!exposureTime) return undefined;
  if (exposureTime >= 1) return exposureTime.toFixed(1) + "s";
  const denom = Math.round(1 / exposureTime);
  return "1/" + denom + "s";
}

function formatAperture(fnumber: number | undefined): string | undefined {
  if (!fnumber) return undefined;
  return "f/" + fnumber.toFixed(1);
}

function formatFocal(focal: number | undefined): string | undefined {
  if (!focal) return undefined;
  return Math.round(focal) + "mm";
}

export async function POST(req: NextRequest) {
  try {
    const { filePath } = await req.json();
    if (!filePath) {
      return NextResponse.json({ error: "filePath required" }, { status: 400 });
    }

    const exif = await exifr.parse(filePath, {
      tiff: true,
      exif: true,
      gps: false,
      iptc: false,
      icc: false,
      jfif: false,
    });

    if (!exif) {
      return NextResponse.json({ metadata: null });
    }

    const camera = [exif.Make, exif.Model].filter(Boolean).join(" ").trim();
    const lens = exif.LensModel || exif.Lens || exif.LensInfo || undefined;

    const metadata: PhotoMetadata = {
      camera: camera || undefined,
      lens: typeof lens === "string" ? lens : undefined,
      iso: exif.ISO || exif.ISOSpeedRatings || undefined,
      shutter: formatShutter(exif.ExposureTime),
      aperture: formatAperture(exif.FNumber || exif.ApertureValue),
      focalLength: formatFocal(exif.FocalLength),
      dateTaken:
        exif.DateTimeOriginal?.toISOString?.() ||
        exif.CreateDate?.toISOString?.() ||
        undefined,
      width: exif.ImageWidth || exif.ExifImageWidth || undefined,
      height: exif.ImageHeight || exif.ExifImageHeight || undefined,
    };

    return NextResponse.json({ metadata });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ metadata: null, error: msg });
  }
}
