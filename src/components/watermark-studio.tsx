"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { Droplet, X } from "lucide-react";
import { cn } from "@/lib/utils";
import type { WatermarkConfig, WatermarkPosition } from "@/types/photo";

type Props = {
  open: boolean;
  config: WatermarkConfig;
  onClose: () => void;
  onChange: (cfg: WatermarkConfig) => void;
};

const POSITIONS: { id: WatermarkPosition; label: string }[] = [
  { id: "top_left", label: "↖" },
  { id: "top_center", label: "↑" },
  { id: "top_right", label: "↗" },
  { id: "center", label: "•" },
  { id: "bottom_left", label: "↙" },
  { id: "bottom_center", label: "↓" },
  { id: "bottom_right", label: "↘" },
];

export default function WatermarkStudio(props: Props) {
  if (!props.open) return null;
  const c = props.config;

  return (
    <div
      onClick={props.onClose}
      className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-6"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-zinc-900 border border-white/10 rounded-2xl p-6 max-w-lg w-full shadow-2xl max-h-[90vh] overflow-y-auto"
      >
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-purple-600/20 flex items-center justify-center">
              <Droplet className="w-5 h-5 text-purple-400" />
            </div>
            <div>
              <h2 className="text-lg font-semibold">Watermark Studio</h2>
              <p className="text-xs text-white/40">Design once, applies on export</p>
            </div>
          </div>
          <button onClick={props.onClose} className="text-white/40 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-4">
          {/* Enable */}
          <label className="flex items-center justify-between p-3 bg-white/5 rounded-lg cursor-pointer">
            <div>
              <p className="text-sm font-medium">Enable watermark on export</p>
              <p className="text-[10px] text-white/40">Only affects new exports</p>
            </div>
            <input
              type="checkbox"
              checked={c.enabled}
              onChange={(e) => props.onChange({ ...c, enabled: e.target.checked })}
              className="w-5 h-5 accent-purple-500"
            />
          </label>

          {/* Text */}
          <div>
            <label className="text-xs uppercase tracking-wider text-white/60 mb-1.5 block">Text</label>
            <input
              type="text"
              value={c.text}
              onChange={(e) => props.onChange({ ...c, text: e.target.value })}
              placeholder="Rocio Photography Studio"
              className="w-full bg-black/40 border border-white/10 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-purple-500"
            />
          </div>

          {/* Position grid */}
          <div>
            <label className="text-xs uppercase tracking-wider text-white/60 mb-1.5 block">Position</label>
            <div className="grid grid-cols-3 gap-1.5 max-w-[180px]">
              {POSITIONS.map((p) => (
                <button
                  key={p.id}
                  onClick={() => props.onChange({ ...c, position: p.id })}
                  className={cn(
                    "h-12 rounded border text-lg transition-colors",
                    c.position === p.id
                      ? "bg-purple-500/20 border-purple-500 text-purple-300"
                      : "bg-white/5 border-white/10 text-white/60 hover:bg-white/10"
                  )}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          {/* Opacity */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs uppercase tracking-wider text-white/60">Opacity</label>
              <span className="text-sm tabular-nums">{c.opacity}%</span>
            </div>
            <Slider
              value={[c.opacity]}
              onValueChange={(v) => props.onChange({ ...c, opacity: v[0] })}
              min={20}
              max={100}
              step={5}
            />
          </div>

          {/* Size */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs uppercase tracking-wider text-white/60">Size</label>
              <span className="text-sm tabular-nums">{c.sizePercent}%</span>
            </div>
            <Slider
              value={[c.sizePercent]}
              onValueChange={(v) => props.onChange({ ...c, sizePercent: v[0] })}
              min={5}
              max={30}
              step={1}
            />
          </div>

          {/* Color */}
          <div>
            <label className="text-xs uppercase tracking-wider text-white/60 mb-1.5 block">Color</label>
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={c.color}
                onChange={(e) => props.onChange({ ...c, color: e.target.value })}
                className="w-12 h-9 rounded cursor-pointer bg-transparent"
              />
              <input
                type="text"
                value={c.color}
                onChange={(e) => props.onChange({ ...c, color: e.target.value })}
                className="flex-1 bg-black/40 border border-white/10 rounded-lg px-3 py-2 text-sm font-mono focus:outline-none focus:border-purple-500"
              />
            </div>
          </div>

          {/* Shadow */}
          <label className="flex items-center justify-between p-3 bg-white/5 rounded-lg cursor-pointer">
            <span className="text-sm">Drop shadow</span>
            <input
              type="checkbox"
              checked={c.shadow}
              onChange={(e) => props.onChange({ ...c, shadow: e.target.checked })}
              className="w-5 h-5 accent-purple-500"
            />
          </label>

          <div className="flex justify-end gap-2 pt-2">
            <Button onClick={props.onClose}>Done</Button>
          </div>
        </div>
      </div>
    </div>
  );
}
