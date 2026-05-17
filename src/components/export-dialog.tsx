"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Download, X, AlertCircle, Droplet } from "lucide-react";
import { cn } from "@/lib/utils";

type ExportScope = "current" | "keep" | "best" | "all";

type Props = {
  open: boolean;
  onClose: () => void;
  onExport: (scope: ExportScope, outputDir: string, quality: number, watermarked: boolean) => Promise<void>;
  counts: { keep: number; best: number; total: number };
  isExporting: boolean;
  progress: { done: number; total: number; failures: string[] } | null;
  watermarkConfigured: boolean;
};

export default function ExportDialog(props: Props) {
  const [outputDir, setOutputDir] = useState("/Users/joselsantiago/Desktop/RocioExport");
  const [scope, setScope] = useState<ExportScope>("keep");
  const [quality, setQuality] = useState(92);
  const [withWatermark, setWithWatermark] = useState(false);

  if (!props.open) return null;

  const scopeCount =
    scope === "current" ? 1 :
    scope === "all" ? props.counts.total :
    scope === "keep" ? props.counts.keep :
    props.counts.best;

  return (
    <div
      onClick={props.isExporting ? undefined : props.onClose}
      className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-6"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-zinc-900 border border-white/10 rounded-2xl p-6 max-w-lg w-full shadow-2xl max-h-[90vh] overflow-y-auto"
      >
        <div className="flex items-start justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-purple-600/20 flex items-center justify-center">
              <Download className="w-5 h-5 text-purple-400" />
            </div>
            <h2 className="text-lg font-semibold">Export Selects</h2>
          </div>
          {!props.isExporting && (
            <button onClick={props.onClose} className="text-white/40 hover:text-white">
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        {props.isExporting && props.progress ? (
          <div className="space-y-4">
            <div>
              <div className="flex items-center justify-between text-sm mb-2">
                <span>Exporting...</span>
                <span className="text-white/60 tabular-nums">
                  {props.progress.done} / {props.progress.total}
                </span>
              </div>
              <div className="h-2 bg-white/10 rounded-full overflow-hidden">
                <div
                  className="h-full bg-purple-500 transition-all"
                  style={{
                    width: (props.progress.done / props.progress.total) * 100 + "%",
                  }}
                />
              </div>
            </div>
            {props.progress.failures.length > 0 && (
              <div className="bg-rose-500/10 border border-rose-500/20 rounded-lg p-3">
                <div className="flex items-center gap-2 mb-1">
                  <AlertCircle className="w-4 h-4 text-rose-400" />
                  <span className="text-xs font-medium text-rose-400">
                    {props.progress.failures.length} failed
                  </span>
                </div>
                <p className="text-xs text-white/50 truncate">
                  {props.progress.failures[props.progress.failures.length - 1]}
                </p>
              </div>
            )}
          </div>
        ) : (
          <>
            <div className="mb-4">
              <label className="block text-sm text-white/60 mb-2">What to export</label>
              <div className="grid grid-cols-2 gap-2">
                <ScopeButton
                  label="Current photo"
                  count={1}
                  active={scope === "current"}
                  onClick={() => setScope("current")}
                />
                <ScopeButton
                  label="Keep only"
                  count={props.counts.keep}
                  active={scope === "keep"}
                  onClick={() => setScope("keep")}
                />
                <ScopeButton
                  label="Best of burst"
                  count={props.counts.best}
                  active={scope === "best"}
                  onClick={() => setScope("best")}
                />
                <ScopeButton
                  label="All photos"
                  count={props.counts.total}
                  active={scope === "all"}
                  onClick={() => setScope("all")}
                />
              </div>
            </div>

            <div className="mb-4">
              <label className="block text-sm text-white/60 mb-2">Output folder</label>
              <input
                type="text"
                value={outputDir}
                onChange={(e) => setOutputDir(e.target.value)}
                className="w-full bg-black/40 border border-white/10 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-purple-500"
              />
            </div>

            <div className="mb-4">
              <div className="flex items-center justify-between text-sm mb-2">
                <span className="text-white/60">JPEG quality</span>
                <span className="text-white tabular-nums">{quality}</span>
              </div>
              <input
                type="range"
                min={60}
                max={100}
                value={quality}
                onChange={(e) => setQuality(parseInt(e.target.value))}
                className="w-full accent-purple-500"
              />
            </div>

            <label
              className={cn(
                "flex items-center justify-between p-3 rounded-lg mb-6 cursor-pointer transition-colors",
                props.watermarkConfigured
                  ? "bg-white/5 hover:bg-white/10"
                  : "bg-white/3 opacity-50 cursor-not-allowed"
              )}
            >
              <div className="flex items-center gap-2">
                <Droplet className="w-4 h-4 text-purple-400" />
                <div>
                  <p className="text-sm">Apply watermark</p>
                  <p className="text-[10px] text-white/40">
                    {props.watermarkConfigured ? "Watermark configured" : "Open Watermark Studio first"}
                  </p>
                </div>
              </div>
              <input
                type="checkbox"
                checked={withWatermark}
                disabled={!props.watermarkConfigured}
                onChange={(e) => setWithWatermark(e.target.checked)}
                className="w-5 h-5 accent-purple-500"
              />
            </label>

            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={props.onClose}>
                Cancel
              </Button>
              <Button
                onClick={() => props.onExport(scope, outputDir, quality, withWatermark)}
                disabled={scopeCount === 0}
              >
                Export {scopeCount} {scopeCount === 1 ? "photo" : "photos"}
              </Button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function ScopeButton(props: {
  label: string;
  count: number;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      onClick={props.onClick}
      disabled={props.count === 0}
      className={
        "rounded-lg border p-3 text-left transition-colors disabled:opacity-40 disabled:cursor-not-allowed " +
        (props.active
          ? "bg-purple-500/20 border-purple-500 text-white"
          : "bg-white/5 border-white/10 hover:bg-white/10 hover:border-white/20 text-white/80")
      }
    >
      <div className="text-sm font-medium">{props.label}</div>
      <div className="text-xs text-white/50 mt-0.5 tabular-nums">
        {props.count} {props.count === 1 ? "photo" : "photos"}
      </div>
    </button>
  );
}
