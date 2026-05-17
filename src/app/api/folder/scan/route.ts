import { NextRequest, NextResponse } from "next/server";
import { readdir, stat } from "fs/promises";
import { join } from "path";
import { isSupportedImage, isRawFile } from "@/types/photo";

export async function POST(req: NextRequest) {
  try {
    const { folderPath } = await req.json();
    if (!folderPath || typeof folderPath !== "string") {
      return NextResponse.json(
        { error: "folderPath is required" },
        { status: 400 }
      );
    }

    const entries = await readdir(folderPath);
    const files = [];

    for (const entry of entries) {
      if (entry.startsWith(".")) continue;
      if (!isSupportedImage(entry)) continue;

      const fullPath = join(folderPath, entry);
      try {
        const stats = await stat(fullPath);
        if (!stats.isFile()) continue;
        files.push({
          path: fullPath,
          name: entry,
          size: stats.size,
          isRaw: isRawFile(entry),
          mtime: stats.mtimeMs,
        });
      } catch {
        // skip unreadable files
      }
    }

    // Sort by filename naturally
    files.sort((a, b) =>
      a.name.localeCompare(b.name, undefined, { numeric: true })
    );

    return NextResponse.json({ files, count: files.length });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
