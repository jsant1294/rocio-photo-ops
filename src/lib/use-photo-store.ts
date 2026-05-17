"use client";

import { useState, useCallback, useMemo } from "react";
import {
  Photo,
  CullStatus,
  Adjustments,
  defaultAdjustments,
  PhotoMetadata,
  AiCullResult,
  AiRetouchResult,
  WatermarkConfig,
  defaultWatermark,
} from "@/types/photo";
import type { ShootModeId } from "@/lib/shoot-modes";

export type PhotoFile = {
  path: string;
  name: string;
  size: number;
  isRaw: boolean;
};

function makeId(path: string): string {
  let hash = 0;
  for (let i = 0; i < path.length; i++) {
    hash = (hash << 5) - hash + path.charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash).toString(36);
}

export function usePhotoStore() {
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [filter, setFilter] = useState<CullStatus | "all">("all");
  const [shootModeId, setShootModeId] = useState<ShootModeId>("general");
  const [referencePhotoId, setReferencePhotoId] = useState<string | null>(null);
  const [watermark, setWatermark] = useState<WatermarkConfig>(defaultWatermark);

  const setFromFiles = useCallback((files: PhotoFile[]) => {
    const next: Photo[] = files.map((f) => ({
      id: makeId(f.path),
      path: f.path,
      name: f.name,
      isRaw: f.isRaw,
      size: f.size,
      status: "unrated" as CullStatus,
      rating: 0,
      adjustments: { ...defaultAdjustments },
      activePreset: null,
      metadata: null,
      thumbUrl: null,
      previewUrl: null,
      aiCull: null,
      aiRetouch: null,
      aiRetouching: false,
      colorMatchedFrom: null,
    }));
    setPhotos(next);
    setActiveIndex(0);
    setReferencePhotoId(null);
  }, []);

  const updatePhoto = useCallback(
    (index: number, updater: (p: Photo) => Photo) => {
      setPhotos((prev) => {
        const next = [...prev];
        if (next[index]) next[index] = updater(next[index]);
        return next;
      });
    },
    []
  );

  const updatePhotoById = useCallback(
    (id: string, updater: (p: Photo) => Photo) => {
      setPhotos((prev) => prev.map((p) => (p.id === id ? updater(p) : p)));
    },
    []
  );

  const setStatus = useCallback((index: number, status: CullStatus) => {
    updatePhoto(index, (p) => ({ ...p, status }));
  }, [updatePhoto]);

  const setRating = useCallback((index: number, rating: number) => {
    updatePhoto(index, (p) => ({ ...p, rating }));
  }, [updatePhoto]);

  const setAdjustments = useCallback((index: number, adjustments: Adjustments) => {
    updatePhoto(index, (p) => ({ ...p, adjustments, activePreset: null }));
  }, [updatePhoto]);

  const setPreset = useCallback((index: number, name: string, adjustments: Adjustments) => {
    updatePhoto(index, (p) => ({ ...p, adjustments, activePreset: name, colorMatchedFrom: null }));
  }, [updatePhoto]);

  const setMetadata = useCallback((index: number, metadata: PhotoMetadata) => {
    updatePhoto(index, (p) => ({ ...p, metadata }));
  }, [updatePhoto]);

  const setAiCull = useCallback((id: string, aiCull: AiCullResult) => {
    updatePhotoById(id, (p) => ({ ...p, aiCull }));
  }, [updatePhotoById]);

  const setAiRetouch = useCallback((id: string, aiRetouch: AiRetouchResult | null) => {
    updatePhotoById(id, (p) => ({ ...p, aiRetouch, aiRetouching: false }));
  }, [updatePhotoById]);

  const setAiRetouching = useCallback((id: string, retouching: boolean) => {
    updatePhotoById(id, (p) => ({ ...p, aiRetouching: retouching }));
  }, [updatePhotoById]);

  const acceptAiSuggestion = useCallback((id: string) => {
    updatePhotoById(id, (p) =>
      p.aiCull ? { ...p, status: p.aiCull.suggestedStatus } : p
    );
  }, [updatePhotoById]);

  const acceptAllAiSuggestions = useCallback((onlyStatus?: CullStatus) => {
    setPhotos((prev) =>
      prev.map((p) => {
        if (!p.aiCull) return p;
        if (onlyStatus && p.aiCull.suggestedStatus !== onlyStatus) return p;
        return { ...p, status: p.aiCull.suggestedStatus };
      })
    );
  }, []);

  const setStatusByIds = useCallback((ids: Set<string>, status: CullStatus) => {
    setPhotos((prev) =>
      prev.map((p) => (ids.has(p.id) ? { ...p, status } : p))
    );
  }, []);

  const autoStarFromCull = useCallback(() => {
    setPhotos((prev) =>
      prev.map((p) => {
        if (!p.aiCull) return p;
        const s = p.aiCull.score;
        let stars = 0;
        if (s >= 90) stars = 5;
        else if (s >= 75) stars = 4;
        else if (s >= 60) stars = 3;
        else if (s >= 40) stars = 2;
        else if (s >= 25) stars = 1;
        return { ...p, rating: stars };
      })
    );
  }, []);

  const setColorMatchedAdjustments = useCallback(
    (id: string, adjustments: Adjustments, refId: string) => {
      updatePhotoById(id, (p) => ({
        ...p,
        adjustments,
        activePreset: null,
        colorMatchedFrom: refId,
      }));
    },
    [updatePhotoById]
  );

  const resetAdjustments = useCallback((index: number) => {
    updatePhoto(index, (p) => ({
      ...p,
      adjustments: { ...defaultAdjustments },
      activePreset: null,
      colorMatchedFrom: null,
    }));
  }, [updatePhoto]);

  const applyToAll = useCallback(
    (adjustments: Adjustments, presetName: string | null) => {
      setPhotos((prev) =>
        prev.map((p) => ({ ...p, adjustments: { ...adjustments }, activePreset: presetName, colorMatchedFrom: null }))
      );
    },
    []
  );

  const filtered = useMemo(() => {
    if (filter === "all") return photos.map((_, i) => i);
    return photos.map((p, i) => (p.status === filter ? i : -1)).filter((i) => i >= 0);
  }, [photos, filter]);

  const counts = useMemo(() => {
    const c = { keep: 0, maybe: 0, reject: 0, best: 0, unrated: 0, total: photos.length };
    for (const p of photos) c[p.status]++;
    return c;
  }, [photos]);

  const goTo = useCallback((index: number) => {
    if (index >= 0 && index < photos.length) setActiveIndex(index);
  }, [photos.length]);

  const goRelative = useCallback((delta: number) => {
    if (photos.length === 0) return;
    const currentFilteredPos = filtered.indexOf(activeIndex);
    if (currentFilteredPos === -1) {
      if (filtered.length > 0) setActiveIndex(filtered[0]);
      return;
    }
    let nextPos = currentFilteredPos + delta;
    if (nextPos < 0) nextPos = filtered.length - 1;
    if (nextPos >= filtered.length) nextPos = 0;
    setActiveIndex(filtered[nextPos]);
  }, [photos.length, filtered, activeIndex]);

  const referencePhoto = useMemo(
    () => photos.find((p) => p.id === referencePhotoId) || null,
    [photos, referencePhotoId]
  );

  return {
    photos,
    activeIndex,
    activePhoto: photos[activeIndex] || null,
    filter,
    setFilter,
    filtered,
    counts,
    shootModeId,
    setShootModeId,
    referencePhotoId,
    referencePhoto,
    setReferencePhotoId,
    watermark,
    setWatermark,
    setFromFiles,
    setStatus,
    setStatusByIds,
    setRating,
    setAdjustments,
    setPreset,
    setMetadata,
    setAiCull,
    setAiRetouch,
    setAiRetouching,
    acceptAiSuggestion,
    acceptAllAiSuggestions,
    autoStarFromCull,
    setColorMatchedAdjustments,
    resetAdjustments,
    applyToAll,
    goTo,
    goRelative,
  };
}
