"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Target, X, Sparkles } from "lucide-react";

type Props = {
  open: boolean;
  availableCount: number; // photos with AI cull data
  totalCount: number;
  onClose: () => void;
  onSubmit: (target: number) => void;
  isRunning: boolean;
};

export default function CullToTargetDialog(props: Props) {
  const [target, setTarget] = useState(80);
  if (!props.open) return null;

  const noAiCull = props.availableCount === 0;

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
              <Target className="w-5 h-5 text-purple-400" />
            </div>
            <div>
              <h2 className="text-lg font-semibold">Cull to target</h2>
              <p className="text-xs text-white/40 mt-0.5">
                AI picks the strongest N photos, distributed across the timeline
              </p>
            </div>
          </div>
          <button onClick={props.onClose} className="text-white/40 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        {noAiCull ? (
          <div className="bg-amber-500/10 border border-amber-500/20 rounded-lg p-3 text-sm text-amber-200">
            Run <strong>AI Cull</strong> first to get scores. Cull-to-target uses those scores to pick the strongest photos.
          </div>
        ) : (
          <>
            <div className="mb-6">
              <div className="flex items-center justify-between text-sm mb-2">
                <span className="text-white/60">Target photo count</span>
                <span className="text-2xl font-bold text-purple-300 tabular-nums">{target}</span>
              </div>
              <input
                type="range"
                min={10}
                max={Math.min(500, props.availableCount)}
                value={target}
                onChange={(e) => setTarget(parseInt(e.target.value))}
                className="w-full accent-purple-500"
              />
              <div className="flex justify-between text-[10px] text-white/40 mt-1">
                <span>10</span>
                <span>{Math.min(500, props.availableCount)}</span>
              </div>

              <div className="mt-3 grid grid-cols-4 gap-2">
                {[40, 80, 150, 250].filter((n) => n <= props.availableCount).map((n) => (
                  <button
                    key={n}
                    onClick={() => setTarget(n)}
                    className={
                      "py-1.5 rounded text-xs border transition-colors " +
                      (target === n
                        ? "bg-purple-500/20 border-purple-500 text-white"
                        : "bg-white/5 border-white/10 hover:bg-white/10")
                    }
                  >
                    {n}
                  </button>
                ))}
              </div>
            </div>

            <div className="bg-purple-950/30 border border-purple-500/20 rounded-lg p-3 mb-4">
              <p className="text-xs text-purple-200 leading-relaxed">
                Selected photos will be marked <strong>Keep</strong>, distributed evenly across the shoot's timeline.
                One per burst, rejects excluded. {props.availableCount} of {props.totalCount} photos have AI scores.
              </p>
            </div>

            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={props.onClose}>
                Cancel
              </Button>
              <Button onClick={() => props.onSubmit(target)} disabled={props.isRunning}>
                <Sparkles className="w-4 h-4" />
                Select {target} photos
              </Button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
