import { NextRequest, NextResponse } from "next/server";

type IncomingPhoto = {
  id: string;
  score: number; // 0-100 from AI Cull
  captureTime: number | null; // epoch ms
  burstGroupId: string | null;
  status: string; // current status
};

/**
 * Cull-to-target: given N photos with AI scores, pick the best `target` photos
 * such that:
 * 1. Highest scores prioritized
 * 2. Photos are distributed across the shoot's timeline (narrative arc)
 * 3. At most one photo per burst (the best of each burst)
 * 4. Photos already marked "reject" excluded
 */
export async function POST(req: NextRequest) {
  try {
    const { photos, target } = (await req.json()) as {
      photos: IncomingPhoto[];
      target: number;
    };

    if (!Array.isArray(photos) || photos.length === 0) {
      return NextResponse.json({ error: "photos required" }, { status: 400 });
    }
    if (!target || target < 1) {
      return NextResponse.json({ error: "target must be >= 1" }, { status: 400 });
    }

    // Filter out rejects
    let candidates = photos.filter((p) => p.status !== "reject");

    if (candidates.length <= target) {
      // Not enough candidates — just return all of them
      return NextResponse.json({
        selectedIds: candidates.map((p) => p.id),
        chapters: [],
      });
    }

    // Phase 1: dedupe bursts — keep only the best in each burst group
    const bestByBurst: Record<string, IncomingPhoto> = {};
    const noBurst: IncomingPhoto[] = [];
    for (const p of candidates) {
      if (p.burstGroupId) {
        const current = bestByBurst[p.burstGroupId];
        if (!current || p.score > current.score) {
          bestByBurst[p.burstGroupId] = p;
        }
      } else {
        noBurst.push(p);
      }
    }
    candidates = [...Object.values(bestByBurst), ...noBurst];

    // Phase 2: distribute across timeline (narrative arc)
    // Split into N "chapters" where N = target. From each chapter, pick the top photo.
    // If timestamps are missing, fall back to pure score sort.

    const haveTimestamps = candidates.filter((p) => p.captureTime !== null).length > candidates.length * 0.5;

    if (!haveTimestamps) {
      // Fallback: pure top-N by score
      candidates.sort((a, b) => b.score - a.score);
      const selected = candidates.slice(0, target);
      return NextResponse.json({
        selectedIds: selected.map((p) => p.id),
        chapters: [],
        mode: "score_only",
      });
    }

    // Sort by time
    const timestamped = candidates
      .filter((p) => p.captureTime !== null)
      .sort((a, b) => (a.captureTime as number) - (b.captureTime as number));

    const startTime = timestamped[0].captureTime as number;
    const endTime = timestamped[timestamped.length - 1].captureTime as number;
    const span = endTime - startTime || 1;

    // Create `target` chapters of equal time span
    const chapters: { startTime: number; endTime: number; photos: IncomingPhoto[] }[] = [];
    for (let i = 0; i < target; i++) {
      const chStart = startTime + (span * i) / target;
      const chEnd = startTime + (span * (i + 1)) / target;
      chapters.push({ startTime: chStart, endTime: chEnd, photos: [] });
    }

    for (const p of timestamped) {
      const t = p.captureTime as number;
      // Find which chapter this photo belongs to
      let chIdx = Math.floor(((t - startTime) / span) * target);
      if (chIdx >= target) chIdx = target - 1;
      chapters[chIdx].photos.push(p);
    }

    // Phase 3: from each chapter, pick the top-scoring photo
    const selected: IncomingPhoto[] = [];
    for (const ch of chapters) {
      if (ch.photos.length === 0) continue;
      ch.photos.sort((a, b) => b.score - a.score);
      selected.push(ch.photos[0]);
    }

    // If some chapters were empty (sparse data), fill remaining slots from highest-scoring unselected
    if (selected.length < target) {
      const selectedIds = new Set(selected.map((p) => p.id));
      const remaining = candidates
        .filter((p) => !selectedIds.has(p.id))
        .sort((a, b) => b.score - a.score);
      while (selected.length < target && remaining.length > 0) {
        selected.push(remaining.shift()!);
      }
    }

    return NextResponse.json({
      selectedIds: selected.map((p) => p.id),
      chapters: chapters.map((c) => ({
        startTime: c.startTime,
        endTime: c.endTime,
        photoCount: c.photos.length,
      })),
      mode: "narrative_distributed",
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Unknown error";
    console.error("Cull-to-target error:", msg);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
