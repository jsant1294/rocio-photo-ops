"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Sparkles, ChevronDown, Check } from "lucide-react";
import { cn } from "@/lib/utils";
import type { RetouchIntensity } from "@/types/photo";

const INTENSITY_LABELS: Record<RetouchIntensity, { label: string; desc: string }> = {
  gentle: { label: "Gentle", desc: "Light cleanup, preserves character" },
  standard: { label: "Standard", desc: "GFPGAN — the workhorse" },
  strong: { label: "Strong", desc: "Heavy restoration + upscale" },
};

type Props = {
  defaultIntensity: RetouchIntensity;
  onProcess: (intensity: RetouchIntensity) => void;
  isProcessing: boolean;
  disabled?: boolean;
  hasResult: boolean;
};

export default function AiRetouchButton(props: Props) {
  const [intensity, setIntensity] = useState<RetouchIntensity>(props.defaultIntensity);
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <div className="relative">
      <div className="flex">
        <Button
          onClick={() => props.onProcess(intensity)}
          disabled={props.disabled || props.isProcessing}
          className="rounded-r-none"
        >
          {props.isProcessing ? (
            <>
              <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              Processing...
            </>
          ) : (
            <>
              <Sparkles className="w-4 h-4" />
              {props.hasResult ? "Re-run AI" : "Process with AI"}
            </>
          )}
        </Button>
        <Button
          onClick={() => setMenuOpen((v) => !v)}
          disabled={props.disabled || props.isProcessing}
          className="rounded-l-none border-l border-white/10 px-2"
        >
          <ChevronDown className="w-4 h-4" />
        </Button>
      </div>

      {menuOpen && (
        <>
          <div
            className="fixed inset-0 z-30"
            onClick={() => setMenuOpen(false)}
          />
          <div className="absolute right-0 top-full mt-1 w-64 bg-zinc-900 border border-white/10 rounded-lg shadow-2xl z-40 p-1">
            <p className="text-[10px] uppercase tracking-wider text-white/40 px-2 py-1.5">
              Retouch Intensity
            </p>
            {(["gentle", "standard", "strong"] as RetouchIntensity[]).map((opt) => (
              <button
                key={opt}
                onClick={() => {
                  setIntensity(opt);
                  setMenuOpen(false);
                }}
                className={cn(
                  "w-full text-left px-2 py-2 rounded hover:bg-white/5 flex items-start gap-2 transition-colors",
                  intensity === opt && "bg-purple-500/10"
                )}
              >
                <div className="w-4 h-4 mt-0.5">
                  {intensity === opt && <Check className="w-4 h-4 text-purple-400" />}
                </div>
                <div>
                  <p className="text-sm font-medium">{INTENSITY_LABELS[opt].label}</p>
                  <p className="text-xs text-white/50">{INTENSITY_LABELS[opt].desc}</p>
                </div>
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
