"use client";

import { Button } from "@/components/ui/button";
import { Sparkles, X, Check } from "lucide-react";

type Props = {
  open: boolean;
  isRunning: boolean;
  progress: { done: number; total: number } | null;
  totalPhotos: number;
  onStart: () => void;
  onClose: () => void;
  onAcceptAllRejects: () => void;
  onAcceptAllKeeps: () => void;
  completedCount: number;
  rejectCount: number;
  keepCount: number;
};

export default function AiCullDialog(props: Props) {
  if (!props.open) return null;

  return (
    <div
      onClick={props.isRunning ? undefined : props.onClose}
      className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-6"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-zinc-900 border border-white/10 rounded-2xl p-6 max-w-md w-full shadow-2xl"
      >
        <div className="flex items-start justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-purple-600/20 flex items-center justify-center">
              <Sparkles className="w-5 h-5 text-purple-400" />
            </div>
            <div>
              <h2 className="text-lg font-semibold">AI Cull</h2>
              <p className="text-xs text-white/40 mt-0.5">
                Sharpness · Duplicates · Burst grouping
              </p>
            </div>
          </div>
          {!props.isRunning && (
            <button onClick={props.onClose} className="text-white/40 hover:text-white">
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        {props.isRunning && props.progress ? (
          <div className="space-y-3">
            <div className="flex items-center justify-between text-sm">
              <span>Analyzing photos...</span>
              <span className="text-white/60 tabular-nums">
                {props.progress.done} / {props.progress.total}
              </span>
            </div>
            <div className="h-2 bg-white/10 rounded-full overflow-hidden">
              <div
                className="h-full bg-purple-500 transition-all"
                style={{
                  width: (props.progress.done / Math.max(1, props.progress.total)) * 100 + "%",
                }}
              />
            </div>
            <p className="text-xs text-white/40 text-center pt-2">
              This runs entirely on your machine — no API cost.
            </p>
          </div>
        ) : props.completedCount > 0 ? (
          <div className="space-y-4">
            <div className="bg-emerald-500/10 border border-emerald-500/20 rounded-lg p-3">
              <p className="text-sm text-emerald-300 font-medium mb-1">
                ✓ Analyzed {props.completedCount} photos
              </p>
              <p className="text-xs text-white/60">
                {props.keepCount} suggested Keep · {props.rejectCount} suggested Reject
              </p>
            </div>

            <div className="space-y-2">
              <p className="text-xs uppercase tracking-wider text-white/40">Quick Actions</p>

              <button
                onClick={props.onAcceptAllKeeps}
                disabled={props.keepCount === 0}
                className="w-full p-3 rounded-lg bg-white/5 border border-white/10 hover:bg-white/10 hover:border-emerald-500/50 transition-colors disabled:opacity-40 disabled:hover:bg-white/5 disabled:hover:border-white/10 text-left"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-white">Accept all suggested Keeps</p>
                    <p className="text-xs text-white/40">Mark {props.keepCount} photos as Keep</p>
                  </div>
                  <Check className="w-5 h-5 text-emerald-400" />
                </div>
              </button>

              <button
                onClick={props.onAcceptAllRejects}
                disabled={props.rejectCount === 0}
                className="w-full p-3 rounded-lg bg-white/5 border border-white/10 hover:bg-white/10 hover:border-rose-500/50 transition-colors disabled:opacity-40 disabled:hover:bg-white/5 disabled:hover:border-white/10 text-left"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-white">Accept all suggested Rejects</p>
                    <p className="text-xs text-white/40">Mark {props.rejectCount} photos as Reject</p>
                  </div>
                  <X className="w-5 h-5 text-rose-400" />
                </div>
              </button>
            </div>

            <Button onClick={props.onClose} variant="outline" className="w-full">
              Close
            </Button>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="text-sm text-white/70 space-y-2">
              <p>
                AI Cull analyzes <strong className="text-white">{props.totalPhotos} photos</strong> for:
              </p>
              <ul className="space-y-1 text-xs text-white/60 pl-4">
                <li>• Sharpness (Laplacian variance)</li>
                <li>• Near-duplicate detection (perceptual hashing)</li>
                <li>• Burst grouping (by capture time)</li>
                <li>• Best-of-burst identification</li>
              </ul>
              <p className="text-xs text-white/50 pt-1">
                Runs locally on your Mac. No API calls. No cost. Roughly 1 second per photo.
              </p>
            </div>

            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={props.onClose}>
                Cancel
              </Button>
              <Button onClick={props.onStart}>
                <Sparkles className="w-4 h-4" />
                Start AI Cull
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
