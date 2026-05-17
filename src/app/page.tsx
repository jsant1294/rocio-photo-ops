"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { Card } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";
import Editor from "@/components/editor";
import ThumbnailStrip from "@/components/thumbnail-strip";
import FolderPicker, { addRecentProject } from "@/components/folder-picker";
import AiEffectsPanel from "@/components/ai-effects-panel";
import FilterBar from "@/components/filter-bar";
import StarRating from "@/components/star-rating";
import MetadataPanel from "@/components/metadata-panel";
import CullButtons from "@/components/cull-buttons";
import ShortcutsHelp from "@/components/shortcuts-help";
import ExportDialog from "@/components/export-dialog";
import ShootModePicker from "@/components/shoot-mode-picker";
import AiCullPanel from "@/components/ai-cull-panel";
import AiRetouchButton from "@/components/ai-retouch-button";
import AiCullDialog from "@/components/ai-cull-dialog";
import CullToTargetDialog from "@/components/cull-to-target-dialog";
import ColorMatchPanel from "@/components/color-match-panel";
import WatermarkStudio from "@/components/watermark-studio";
import BurstViewer from "@/components/burst-viewer";
import { usePhotoStore } from "@/lib/use-photo-store";
import { Adjustments, RetouchIntensity } from "@/types/photo";
import { getShootMode, type Preset, type ShootModeId } from "@/lib/shoot-modes";
import {
  Sparkles, LayoutDashboard, Layers, Wand2, Clock, FolderPlus, Folder,
  Download, Bell, ChevronDown, Gem, FolderOpen, Target, Star, Droplet, Camera,
} from "lucide-react";

export default function Home() {
  const store = usePhotoStore();
  const [folderPickerOpen, setFolderPickerOpen] = useState(false);
  const [exportDialogOpen, setExportDialogOpen] = useState(false);
  const [shootModePickerOpen, setShootModePickerOpen] = useState(false);
  const [aiCullDialogOpen, setAiCullDialogOpen] = useState(false);
  const [targetDialogOpen, setTargetDialogOpen] = useState(false);
  const [watermarkStudioOpen, setWatermarkStudioOpen] = useState(false);
  const [burstViewerOpen, setBurstViewerOpen] = useState(false);
  const [folderName, setFolderName] = useState<string>("Untitled Session");
  const [scanError, setScanError] = useState<string | null>(null);
  const [isLoadingFolder, setIsLoadingFolder] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [exportProgress, setExportProgress] = useState<{ done: number; total: number; failures: string[] } | null>(null);
  const [isCulling, setIsCulling] = useState(false);
  const [cullProgress, setCullProgress] = useState<{ done: number; total: number } | null>(null);
  const [isMatching, setIsMatching] = useState(false);
  const [autoDetectSuggestion, setAutoDetectSuggestion] = useState<{ mode: ShootModeId; reason: string; confidence: number } | null>(null);

  const active = store.activePhoto;
  const mode = getShootMode(store.shootModeId);
  const isReference = !!active && active.id === store.referencePhotoId;

  useEffect(() => {
    if (!active || active.metadata) return;
    fetch("/api/raw/metadata", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ filePath: active.path }),
    })
      .then((r) => r.json())
      .then((data) => {
        if (data.metadata) store.setMetadata(store.activeIndex, data.metadata);
      })
      .catch(() => {});
  }, [active?.id]);

  const handleFolderSubmit = async (folderPath: string) => {
    setFolderPickerOpen(false);
    setIsLoadingFolder(true);
    setScanError(null);
    setAutoDetectSuggestion(null);
    try {
      const res = await fetch("/api/folder/scan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ folderPath }),
      });
      const data = await res.json();
      if (data.error) { setScanError(data.error); return; }
      if (!data.files || data.files.length === 0) {
        setScanError("No supported images found in that folder"); return;
      }
      store.setFromFiles(data.files);
      const name = folderPath.split("/").filter(Boolean).pop() || "Session";
      setFolderName(name);
      addRecentProject(folderPath);

      const samples = data.files.slice(0, 6).map((f: { path: string; isRaw: boolean }) => ({ path: f.path, isRaw: f.isRaw }));
      try {
        const detectRes = await fetch("/api/ai/detect-mode", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ samples }),
        });
        const detectData = await detectRes.json();
        if (detectData.suggestedMode) {
          setAutoDetectSuggestion({
            mode: detectData.suggestedMode,
            reason: detectData.reason,
            confidence: detectData.confidence,
          });
        }
      } catch {}

      setShootModePickerOpen(true);
    } catch (err) {
      setScanError(err instanceof Error ? err.message : "Failed to scan folder");
    } finally {
      setIsLoadingFolder(false);
    }
  };

  const updateAdjustment = (key: keyof Adjustments, value: number) => {
    if (!active) return;
    store.setAdjustments(store.activeIndex, { ...active.adjustments, [key]: value });
  };

  const applyPreset = (preset: Preset) => {
    if (!active) return;
    store.setPreset(store.activeIndex, preset.name, preset.adjustments);
  };

  const resetActive = () => active && store.resetAdjustments(store.activeIndex);

  const applyCurrentToAll = () => {
    if (!active) return;
    if (!confirm("Apply current adjustments to all " + store.photos.length + " photos?")) return;
    store.applyToAll(active.adjustments, active.activePreset);
  };

  const runAiCull = async () => {
    setIsCulling(true);
    setCullProgress({ done: 0, total: store.photos.length });
    try {
      const captureTimes: Record<string, number> = {};
      for (const p of store.photos) {
        if (p.metadata?.dateTaken) {
          const t = new Date(p.metadata.dateTaken).getTime();
          if (!isNaN(t)) captureTimes[p.id] = t;
        }
      }
      const BATCH = 5;
      let done = 0;
      for (let i = 0; i < store.photos.length; i += BATCH) {
        const batch = store.photos.slice(i, i + BATCH);
        const res = await fetch("/api/ai/cull", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            photos: batch.map((p) => ({ id: p.id, path: p.path, isRaw: p.isRaw })),
            shootModeId: store.shootModeId,
            captureTimes,
          }),
        });
        const data = await res.json();
        if (data.error) throw new Error(data.error);
        if (data.results) {
          for (const id in data.results) store.setAiCull(id, data.results[id]);
        }
        done += batch.length;
        setCullProgress({ done, total: store.photos.length });
      }
    } catch (err) {
      alert("AI Cull failed: " + (err instanceof Error ? err.message : "unknown"));
    } finally {
      setIsCulling(false);
    }
  };

  const runAiRetouch = async (intensity: RetouchIntensity) => {
    if (!active) return;
    const photoId = active.id;
    store.setAiRetouching(photoId, true);
    try {
      const res = await fetch("/api/ai/retouch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ filePath: active.path, intensity }),
      });
      const data = await res.json();
      if (data.error) throw new Error(data.error);
      store.setAiRetouch(photoId, {
        retouchedUrl: data.retouchedDataUrl,
        intensity: data.intensity,
        modelUsed: data.modelUsed,
        processedAt: Date.now(),
      });
    } catch (err) {
      store.setAiRetouching(photoId, false);
      alert("AI Retouch failed: " + (err instanceof Error ? err.message : "unknown"));
    }
  };

  const runCullToTarget = async (target: number) => {
    const candidates = store.photos.filter((p) => p.aiCull).map((p) => ({
      id: p.id,
      score: p.aiCull!.score,
      captureTime: p.metadata?.dateTaken ? new Date(p.metadata.dateTaken).getTime() : null,
      burstGroupId: p.aiCull!.burstGroupId,
      status: p.status,
    }));
    try {
      const res = await fetch("/api/ai/cull-to-target", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ photos: candidates, target }),
      });
      const data = await res.json();
      if (data.error) throw new Error(data.error);
      const selectedIds = new Set<string>(data.selectedIds);
      store.setStatusByIds(selectedIds, "keep");
      const nonSelected = new Set<string>(
        store.photos.filter((p) => !selectedIds.has(p.id) && p.status === "unrated").map((p) => p.id)
      );
      store.setStatusByIds(nonSelected, "reject");
      setTargetDialogOpen(false);
      alert("Selected " + selectedIds.size + " photos as Keep. " + nonSelected.size + " others marked as Reject.");
    } catch (err) {
      alert("Cull-to-target failed: " + (err instanceof Error ? err.message : "unknown"));
    }
  };

  const handleMatchCurrent = async () => {
    if (!active || !store.referencePhoto) return;
    setIsMatching(true);
    try {
      const res = await fetch("/api/ai/color-match", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          referencePath: store.referencePhoto.path,
          referenceIsRaw: store.referencePhoto.isRaw,
          targetPath: active.path,
          targetIsRaw: active.isRaw,
        }),
      });
      const data = await res.json();
      if (data.error) throw new Error(data.error);
      store.setColorMatchedAdjustments(active.id, data.adjustments, store.referencePhoto.id);
    } catch (err) {
      alert("Color match failed: " + (err instanceof Error ? err.message : "unknown"));
    } finally {
      setIsMatching(false);
    }
  };

  const handleMatchAll = async () => {
    if (!store.referencePhoto) return;
    if (!confirm("Match all " + store.photos.length + " photos to the reference?")) return;
    setIsMatching(true);
    try {
      const targets = store.photos
        .filter((p) => p.id !== store.referencePhoto!.id)
        .map((p) => ({ id: p.id, path: p.path, isRaw: p.isRaw }));
      const res = await fetch("/api/ai/color-match", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          referencePath: store.referencePhoto.path,
          referenceIsRaw: store.referencePhoto.isRaw,
          targets,
        }),
      });
      const data = await res.json();
      if (data.error) throw new Error(data.error);
      for (const id in data.results) {
        store.setColorMatchedAdjustments(id, data.results[id], store.referencePhoto.id);
      }
      alert("Matched " + Object.keys(data.results).length + " photos to the reference.");
    } catch (err) {
      alert("Batch match failed: " + (err instanceof Error ? err.message : "unknown"));
    } finally {
      setIsMatching(false);
    }
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (target.tagName === "INPUT" || target.tagName === "TEXTAREA") return;
      if (!active) return;
      if (e.key === "ArrowRight") { e.preventDefault(); store.goRelative(1); }
      else if (e.key === "ArrowLeft") { e.preventDefault(); store.goRelative(-1); }
      else if (e.key === "k" || e.key === "K") store.setStatus(store.activeIndex, active.status === "keep" ? "unrated" : "keep");
      else if (e.key === "m" || e.key === "M") store.setStatus(store.activeIndex, active.status === "maybe" ? "unrated" : "maybe");
      else if (e.key === "r" || e.key === "R") {
        if (e.metaKey || e.ctrlKey) { e.preventDefault(); resetActive(); }
        else store.setStatus(store.activeIndex, active.status === "reject" ? "unrated" : "reject");
      }
      else if (e.key === "b" || e.key === "B") store.setStatus(store.activeIndex, active.status === "best" ? "unrated" : "best");
      else if (e.key === "u" || e.key === "U") store.setStatus(store.activeIndex, "unrated");
      else if (["0", "1", "2", "3", "4", "5"].includes(e.key)) store.setRating(store.activeIndex, parseInt(e.key));
      else if (e.key >= "6" && e.key <= "9") {
        const idx = parseInt(e.key) - 6;
        if (mode.presets[idx]) applyPreset(mode.presets[idx]);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [active, store, mode]);

  const handleExport = async (
    scope: "current" | "keep" | "best" | "all",
    outputDir: string,
    quality: number,
    withWatermark: boolean
  ) => {
    let indices: number[];
    if (scope === "current") indices = [store.activeIndex];
    else if (scope === "keep") indices = store.photos.map((p, i) => (p.status === "keep" ? i : -1)).filter((i) => i >= 0);
    else if (scope === "best") indices = store.photos.map((p, i) => (p.status === "best" ? i : -1)).filter((i) => i >= 0);
    else indices = store.photos.map((_, i) => i);
    if (indices.length === 0) return;
    setIsExporting(true);
    setExportProgress({ done: 0, total: indices.length, failures: [] });
    const failures: string[] = [];
    for (let i = 0; i < indices.length; i++) {
      const photo = store.photos[indices[i]];
      try {
        const res = await fetch("/api/export/jpeg", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            filePath: photo.path,
            outputDir,
            adjustments: photo.adjustments,
            quality,
            watermark: withWatermark ? store.watermark : null,
          }),
        });
        const data = await res.json();
        if (data.error) failures.push(photo.name + ": " + data.error);
      } catch (err) {
        failures.push(photo.name + ": " + (err instanceof Error ? err.message : "failed"));
      }
      setExportProgress({ done: i + 1, total: indices.length, failures });
    }
    setTimeout(() => {
      setIsExporting(false);
      setExportProgress(null);
      setExportDialogOpen(false);
      alert("Exported " + (indices.length - failures.length) + " of " + indices.length + " photos to:\n" + outputDir);
    }, 800);
  };

  const hasPhotos = store.photos.length > 0;
  const culledCount = store.photos.filter((p) => p.aiCull).length;
  const suggestedKeeps = store.photos.filter((p) => p.aiCull?.suggestedStatus === "keep").length;
  const suggestedRejects = store.photos.filter((p) => p.aiCull?.suggestedStatus === "reject").length;
  const burstPhotos = active?.aiCull?.burstGroupId
    ? store.photos.filter((p) => p.aiCull?.burstGroupId === active.aiCull?.burstGroupId)
    : [];

  return (
    <div className="min-h-screen bg-[#0a0a0f] text-white flex">
      <aside className="w-64 border-r border-white/5 bg-[#0d0d14] p-4 flex flex-col gap-6">
        <div className="flex items-center gap-2 px-2 pt-2">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-purple-500 to-purple-700 flex items-center justify-center">
            <Sparkles className="w-4 h-4 text-white" />
          </div>
          <span className="font-semibold tracking-tight">
            AI <span className="text-purple-400">RETOUCH</span> STUDIO
          </span>
        </div>

        <div>
          <p className="text-xs text-white/40 px-2 mb-2 uppercase tracking-wider">Workspace</p>
          <nav className="space-y-1">
            <NavItem icon={<LayoutDashboard className="w-4 h-4" />} label="Dashboard" active />
            <NavItem icon={<Layers className="w-4 h-4" />} label="Batch Processing" />
            <NavItem icon={<Wand2 className="w-4 h-4" />} label="Presets" />
            <NavItem icon={<Clock className="w-4 h-4" />} label="History" />
          </nav>
        </div>

        <div>
          <p className="text-xs text-white/40 px-2 mb-2 uppercase tracking-wider">Current Shoot</p>
          <button onClick={() => setShootModePickerOpen(true)} className="w-full flex items-center gap-3 px-2 py-2 rounded-lg text-sm hover:bg-white/5 transition-colors">
            <span className="text-2xl">{mode.emoji}</span>
            <div className="text-left flex-1 min-w-0">
              <p className="text-sm font-medium truncate">{mode.name}</p>
              <p className="text-[10px] text-white/40 truncate">Click to change</p>
            </div>
          </button>
        </div>

        <div>
          <p className="text-xs text-white/40 px-2 mb-2 uppercase tracking-wider">Projects</p>
          <nav className="space-y-1">
            <button onClick={() => setFolderPickerOpen(true)} className="w-full flex items-center gap-3 px-2 py-2 rounded-lg text-sm cursor-pointer transition-colors text-white/60 hover:bg-white/5 hover:text-white">
              <FolderPlus className="w-4 h-4" />
              <span>New Shoot Folder</span>
            </button>
            {hasPhotos && (
              <div className="flex items-center gap-3 px-2 py-2 rounded-lg text-sm bg-purple-600/20 text-white">
                <Folder className="w-4 h-4 text-purple-400" />
                <span className="truncate">{folderName}</span>
              </div>
            )}
          </nav>
        </div>

        <div>
          <p className="text-xs text-white/40 px-2 mb-2 uppercase tracking-wider">Tools</p>
          <nav className="space-y-1">
            <button onClick={() => setWatermarkStudioOpen(true)} className="w-full flex items-center gap-3 px-2 py-2 rounded-lg text-sm cursor-pointer transition-colors text-white/60 hover:bg-white/5 hover:text-white">
              <Droplet className="w-4 h-4" />
              <span>Watermark Studio</span>
              {store.watermark.enabled && <span className="ml-auto w-2 h-2 rounded-full bg-purple-400" />}
            </button>
            <button onClick={() => setTargetDialogOpen(true)} disabled={!hasPhotos} className="w-full flex items-center gap-3 px-2 py-2 rounded-lg text-sm cursor-pointer transition-colors text-white/60 hover:bg-white/5 hover:text-white disabled:opacity-50 disabled:cursor-not-allowed">
              <Target className="w-4 h-4" />
              <span>Cull to Target</span>
            </button>
            <button onClick={() => store.autoStarFromCull()} disabled={culledCount === 0} className="w-full flex items-center gap-3 px-2 py-2 rounded-lg text-sm cursor-pointer transition-colors text-white/60 hover:bg-white/5 hover:text-white disabled:opacity-50 disabled:cursor-not-allowed">
              <Star className="w-4 h-4" />
              <span>Auto-Star from AI</span>
            </button>
          </nav>
        </div>

        <div className="mt-auto">
          <Card className="bg-gradient-to-br from-purple-900/40 to-purple-950/40 border-purple-500/20 p-4">
            <div className="flex items-center gap-2 mb-2">
              <Gem className="w-4 h-4 text-purple-400" />
              <span className="text-sm font-semibold text-purple-300">PRO PLAN</span>
            </div>
            <p className="text-xs text-white/60 mb-3">Unlock Batch, AI Brain & More</p>
            <Button className="w-full">Upgrade to Pro</Button>
          </Card>
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 border-b border-white/5 flex items-center justify-between px-6">
          <nav className="flex items-center gap-8 text-sm">
            <a className="text-white/70 hover:text-white cursor-pointer">Home</a>
            <a className="text-white/70 hover:text-white cursor-pointer">Projects</a>
            <a className="text-white/70 hover:text-white cursor-pointer">Presets</a>
            <a className="text-white/70 hover:text-white cursor-pointer">History</a>
          </nav>
          <div className="flex items-center gap-4">
            <ShortcutsHelp />
            <Button>Upgrade Plan</Button>
            <button className="text-white/60 hover:text-white"><Bell className="w-5 h-5" /></button>
            <div className="flex items-center gap-2">
              <Avatar className="w-8 h-8"><AvatarFallback className="bg-purple-600 text-xs">L</AvatarFallback></Avatar>
              <span className="text-sm">Lucio</span>
              <span className="text-[10px] bg-purple-600/30 text-purple-300 px-2 py-0.5 rounded-full">Pro</span>
              <ChevronDown className="w-4 h-4 text-white/40" />
            </div>
          </div>
        </header>

        <main className="flex-1 p-6 flex gap-6 min-h-0">
          <section className="flex-1 flex flex-col min-w-0">
            <div className="flex items-center justify-between mb-4 gap-4">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-3 flex-wrap">
                  <h1 className="text-2xl font-semibold truncate">{folderName}</h1>
                  {hasPhotos && <span className="text-sm text-white/40 tabular-nums shrink-0">{store.activeIndex + 1} of {store.photos.length}</span>}
                  <span className="text-xs px-2 py-0.5 rounded-full bg-white/5 border border-white/10 text-white/60 flex items-center gap-1 shrink-0">
                    <span>{mode.emoji}</span><span>{mode.name}</span>
                  </span>
                </div>
                <p className="text-sm text-white/40 mt-1 truncate">{active ? active.name : "Open a shoot folder to begin"}</p>
              </div>
              <div className="flex gap-2 shrink-0 flex-wrap">
                <Button variant="outline" onClick={() => setFolderPickerOpen(true)}><FolderOpen className="w-4 h-4" />Open Folder</Button>
                <Button variant="outline" onClick={() => setAiCullDialogOpen(true)} disabled={!hasPhotos}><Sparkles className="w-4 h-4" />AI Cull</Button>
                {active?.aiCull?.burstGroupId && (
                  <Button variant="outline" onClick={() => setBurstViewerOpen(true)}><Camera className="w-4 h-4" />Burst ({burstPhotos.length})</Button>
                )}
                <AiRetouchButton defaultIntensity={mode.defaultRetouchIntensity} onProcess={runAiRetouch} isProcessing={!!active?.aiRetouching} disabled={!active} hasResult={!!active?.aiRetouch} />
                <Button onClick={() => setExportDialogOpen(true)} disabled={!hasPhotos}><Download className="w-4 h-4" />Export</Button>
              </div>
            </div>

            {hasPhotos && (
              <div className="flex items-center justify-between mb-3 gap-4 flex-wrap">
                <FilterBar filter={store.filter} setFilter={store.setFilter} counts={store.counts} />
                {active && (
                  <div className="flex items-center gap-3">
                    <span className="text-xs text-white/40 uppercase tracking-wider">Rating</span>
                    <StarRating value={active.rating} onChange={(r) => store.setRating(store.activeIndex, r)} />
                  </div>
                )}
              </div>
            )}

            <Editor photo={active} isReference={isReference} onFolderRequest={() => setFolderPickerOpen(true)} />

            {scanError && <div className="mt-3 bg-rose-500/10 border border-rose-500/20 rounded-lg px-3 py-2 text-sm text-rose-300">{scanError}</div>}
            {isLoadingFolder && (
              <div className="mt-3 bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-sm text-white/60 flex items-center gap-2">
                <div className="w-4 h-4 border-2 border-purple-500 border-t-transparent rounded-full animate-spin" />
                Scanning folder...
              </div>
            )}

            {hasPhotos && (
              <div className="mt-4">
                <ThumbnailStrip photos={store.photos} visibleIndices={store.filtered} activeIndex={store.activeIndex} onSelect={store.goTo} />
              </div>
            )}
          </section>

          <aside className="w-80 space-y-4 shrink-0 overflow-y-auto">
            <div className="flex items-center gap-2">
              <p className="text-sm font-medium">AI ASSISTANT</p>
              <span className="text-[10px] bg-purple-600/30 text-purple-300 px-2 py-0.5 rounded-full">BETA</span>
            </div>

            {active ? (
              <>
                <AiCullPanel aiCull={active.aiCull} currentStatus={active.status} onAccept={() => store.acceptAiSuggestion(active.id)} />

                <ColorMatchPanel
                  referencePhoto={store.referencePhoto}
                  activePhoto={active}
                  isMatching={isMatching}
                  onSetReference={() => store.setReferencePhotoId(active.id)}
                  onClearReference={() => store.setReferencePhotoId(null)}
                  onMatchCurrent={handleMatchCurrent}
                  onMatchAll={handleMatchAll}
                />

                <AiEffectsPanel activeFilePath={active.path} disabled={!active} />

                <div>
                  <p className="text-xs text-white/40 mb-2 uppercase tracking-wider">Cull Decision</p>
                  <CullButtons status={active.status} onChange={(s) => store.setStatus(store.activeIndex, s)} />
                </div>

                <MetadataPanel metadata={active.metadata} fileName={active.name} fileSize={active.size} />

                <div>
                  <div className="flex items-center justify-between mb-2">
                    <p className="text-xs text-white/40 uppercase tracking-wider">{mode.emoji} {mode.name} Presets</p>
                    <button onClick={applyCurrentToAll} className="text-xs text-purple-400 hover:text-purple-300">Apply to all</button>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    {mode.presets.map((p) => (
                      <button key={p.id} onClick={() => applyPreset(p)}
                        className={cn("text-left rounded-lg border p-2 transition-colors",
                          active.activePreset === p.name
                            ? "bg-purple-500/20 border-purple-500"
                            : "bg-white/5 border-white/10 hover:bg-white/10 hover:border-purple-500/50")}>
                        <div className="w-full h-8 rounded mb-1.5" style={{ background: p.gradient }} />
                        <p className="text-xs font-medium truncate">{p.name.replace("Rocio ", "")}</p>
                        <p className="text-[10px] text-white/40 truncate">{p.description}</p>
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-3">
                    <p className="text-xs text-white/40 uppercase tracking-wider">Adjustments</p>
                    <button onClick={resetActive} className="text-xs text-purple-400">Reset</button>
                  </div>
                  <div className="space-y-4">
                    <SliderRow label="Authentic ↔ Editorial" value={active.adjustments.styleSpectrum} onChange={(v) => updateAdjustment("styleSpectrum", v)} min={-50} max={50} master />
                    <SliderRow label="Brightness" value={active.adjustments.brightness} onChange={(v) => updateAdjustment("brightness", v)} min={-50} max={50} />
                    <SliderRow label="Contrast" value={active.adjustments.contrast} onChange={(v) => updateAdjustment("contrast", v)} min={-50} max={50} />
                    <SliderRow label="Saturation" value={active.adjustments.saturation} onChange={(v) => updateAdjustment("saturation", v)} min={-100} max={100} />
                    <SliderRow label="Warmth" value={active.adjustments.warmth} onChange={(v) => updateAdjustment("warmth", v)} min={-50} max={50} />
                    <SliderRow label="Skin Smoothing" value={active.adjustments.blur} onChange={(v) => updateAdjustment("blur", v)} min={0} max={20} />
                  </div>
                </div>
              </>
            ) : (
              <Card className="bg-white/5 border-white/10 p-4">
                <div className="flex items-center gap-2 mb-2">
                  <Sparkles className="w-4 h-4 text-purple-400" />
                  <span className="text-sm font-medium">Waiting for photos...</span>
                </div>
                <p className="text-xs text-white/50">Open a folder of RAW or JPEG files to begin culling and editing.</p>
              </Card>
            )}

            <Card className="bg-purple-950/30 border-purple-500/20 p-4">
              <div className="flex items-center gap-2 mb-1">
                <Sparkles className="w-4 h-4 text-purple-400" />
                <span className="text-xs font-semibold text-purple-300">AI BRAIN ACTIVE</span>
              </div>
              <p className="text-xs text-white/60">
                Press <kbd className="px-1 bg-white/10 rounded text-[10px]">?</kbd> for keyboard shortcuts.
              </p>
            </Card>
          </aside>
        </main>
      </div>

      <FolderPicker open={folderPickerOpen} onClose={() => setFolderPickerOpen(false)} onSubmit={handleFolderSubmit} />
      <ShootModePicker open={shootModePickerOpen} current={store.shootModeId} onClose={() => setShootModePickerOpen(false)} onSelect={(id) => store.setShootModeId(id)} suggestion={autoDetectSuggestion} />
      <AiCullDialog open={aiCullDialogOpen} isRunning={isCulling} progress={cullProgress} totalPhotos={store.photos.length} onStart={runAiCull} onClose={() => setAiCullDialogOpen(false)} onAcceptAllRejects={() => store.acceptAllAiSuggestions("reject")} onAcceptAllKeeps={() => store.acceptAllAiSuggestions("keep")} completedCount={culledCount} rejectCount={suggestedRejects} keepCount={suggestedKeeps} />
      <CullToTargetDialog open={targetDialogOpen} availableCount={culledCount} totalCount={store.photos.length} onClose={() => setTargetDialogOpen(false)} onSubmit={runCullToTarget} isRunning={false} />
      <WatermarkStudio open={watermarkStudioOpen} config={store.watermark} onClose={() => setWatermarkStudioOpen(false)} onChange={store.setWatermark} />
      <BurstViewer open={burstViewerOpen} burstPhotos={burstPhotos} activePhotoId={active?.id || null} onClose={() => setBurstViewerOpen(false)} onMarkBest={(id) => store.setStatusByIds(new Set([id]), "best")} onSelect={(id) => { const idx = store.photos.findIndex((p) => p.id === id); if (idx >= 0) store.goTo(idx); }} />
      <ExportDialog open={exportDialogOpen} onClose={() => setExportDialogOpen(false)} onExport={handleExport} counts={{ keep: store.counts.keep, best: store.counts.best, total: store.counts.total }} isExporting={isExporting} progress={exportProgress} watermarkConfigured={store.watermark.enabled} />
    </div>
  );
}

function NavItem(props: { icon: React.ReactNode; label: string; active?: boolean }) {
  const classes = cn("flex items-center gap-3 px-2 py-2 rounded-lg text-sm cursor-pointer transition-colors",
    props.active ? "bg-purple-600/20 text-white" : "text-white/60 hover:bg-white/5 hover:text-white");
  return <a className={classes}>{props.icon}<span>{props.label}</span></a>;
}

function SliderRow(props: { label: string; value: number; onChange: (v: number) => void; min: number; max: number; master?: boolean }) {
  return (
    <div className={props.master ? "pb-3 border-b border-white/5" : ""}>
      <div className="flex items-center justify-between mb-2">
        <span className={cn("text-sm", props.master ? "text-purple-300 font-medium" : "text-white/80")}>{props.label}</span>
        <span className="text-sm text-white/60 tabular-nums">{props.value}</span>
      </div>
      <Slider value={[props.value]} onValueChange={(v) => props.onChange(v[0])} min={props.min} max={props.max} step={1} />
    </div>
  );
}
