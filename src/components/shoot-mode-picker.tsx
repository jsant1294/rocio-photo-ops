"use client";

import { Button } from "@/components/ui/button";
import { X, Sparkles } from "lucide-react";
import { SHOOT_MODES, getShootMode, type ShootModeId } from "@/lib/shoot-modes";
import { cn } from "@/lib/utils";

type Suggestion = {
  mode: ShootModeId;
  reason: string;
  confidence: number;
} | null;

type Props = {
  open: boolean;
  current: ShootModeId;
  onClose: () => void;
  onSelect: (id: ShootModeId) => void;
  suggestion?: Suggestion;
};

export default function ShootModePicker(props: Props) {
  if (!props.open) return null;
  const suggested = props.suggestion ? getShootMode(props.suggestion.mode) : null;
  const confidence = props.suggestion?.confidence || 0;
  const confidencePct = Math.round(confidence * 100);

  return (
    <div
      onClick={props.onClose}
      className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-6"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-zinc-900 border border-white/10 rounded-2xl p-6 max-w-2xl w-full shadow-2xl max-h-[85vh] overflow-y-auto"
      >
        <div className="flex items-center justify-between mb-2">
          <div>
            <h2 className="text-lg font-semibold">What kind of shoot?</h2>
            <p className="text-xs text-white/40 mt-1">
              The mode tunes culling, presets, and retouch defaults for the occasion
            </p>
          </div>
          <button onClick={props.onClose} className="text-white/40 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        {suggested && confidencePct >= 30 && (
          <div className="mt-4 bg-purple-500/10 border border-purple-500/30 rounded-lg p-3">
            <div className="flex items-start gap-3">
              <Sparkles className="w-4 h-4 text-purple-400 mt-0.5 shrink-0" />
              <div className="flex-1 min-w-0">
                <p className="text-sm text-purple-200">
                  AI thinks this is a <strong>{suggested.emoji} {suggested.name}</strong> shoot ({confidencePct}% confidence)
                </p>
                <p className="text-xs text-white/50 mt-0.5">{props.suggestion!.reason}</p>
              </div>
              <Button
                onClick={() => {
                  props.onSelect(suggested.id);
                  props.onClose();
                }}
                className="shrink-0"
              >
                Use
              </Button>
            </div>
          </div>
        )}

        <div className="grid grid-cols-2 gap-3 mt-4">
          {SHOOT_MODES.map((mode) => {
            const active = mode.id === props.current;
            const isSuggested = mode.id === props.suggestion?.mode;
            return (
              <button
                key={mode.id}
                onClick={() => {
                  props.onSelect(mode.id);
                  props.onClose();
                }}
                className={cn(
                  "rounded-xl border p-4 text-left transition-all relative",
                  active
                    ? "bg-purple-500/15 border-purple-500"
                    : isSuggested
                    ? "bg-purple-500/5 border-purple-500/40 hover:bg-purple-500/15"
                    : "bg-white/5 border-white/10 hover:bg-white/10 hover:border-white/20"
                )}
              >
                {isSuggested && (
                  <span className="absolute top-2 right-2 text-[9px] bg-purple-600/40 text-purple-200 px-1.5 py-0.5 rounded uppercase tracking-wider">
                    AI Pick
                  </span>
                )}
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-2xl">{mode.emoji}</span>
                  <div>
                    <p className="text-sm font-semibold">{mode.name}</p>
                    <p className="text-[10px] text-white/40">{mode.nameEs}</p>
                  </div>
                </div>
                <p className="text-xs text-white/60 mt-1">{mode.description}</p>
                <div className="mt-2 flex gap-1">
                  {mode.presets.slice(0, 4).map((p) => (
                    <div
                      key={p.id}
                      className="w-6 h-6 rounded"
                      style={{ background: p.gradient }}
                      title={p.name}
                    />
                  ))}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
