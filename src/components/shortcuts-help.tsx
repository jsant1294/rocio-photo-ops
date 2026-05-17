"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import { Keyboard, X } from "lucide-react";

const SHORTCUTS: { keys: string[]; label: string; group: string }[] = [
  { keys: ["←", "→"], label: "Previous / next photo", group: "Navigation" },
  { keys: ["K"], label: "Mark Keep", group: "Culling" },
  { keys: ["M"], label: "Mark Maybe", group: "Culling" },
  { keys: ["R"], label: "Mark Reject", group: "Culling" },
  { keys: ["B"], label: "Mark Best of Burst", group: "Culling" },
  { keys: ["U"], label: "Unrate (clear status)", group: "Culling" },
  { keys: ["1", "→", "5"], label: "Star rating 1–5", group: "Rating" },
  { keys: ["0"], label: "Clear rating", group: "Rating" },
  { keys: ["6", "7", "8", "9"], label: "Apply preset 1–4", group: "Presets" },
  { keys: ["Cmd", "R"], label: "Reset adjustments", group: "Presets" },
  { keys: ["?"], label: "Toggle this help", group: "Help" },
];

export default function ShortcutsHelp() {
  const [open, setOpen] = useState(false);

  // Toggle on '?'
  if (typeof window !== "undefined") {
    // intentionally registered in page.tsx with the rest of the shortcuts
  }

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="text-white/40 hover:text-white/80 transition-colors"
        title="Keyboard shortcuts (?)"
      >
        <Keyboard className="w-5 h-5" />
      </button>
      {open && (
        <div
          onClick={() => setOpen(false)}
          className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-6"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-zinc-900 border border-white/10 rounded-2xl p-6 max-w-md w-full shadow-2xl"
          >
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold">Keyboard shortcuts</h2>
              <button onClick={() => setOpen(false)} className="text-white/40 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="space-y-3">
              {SHORTCUTS.map((s, i) => (
                <div key={i} className="flex items-center justify-between">
                  <span className="text-sm text-white/70">{s.label}</span>
                  <div className="flex items-center gap-1">
                    {s.keys.map((k, j) => (
                      <kbd
                        key={j}
                        className="px-2 py-0.5 bg-white/10 border border-white/10 rounded text-xs font-mono"
                      >
                        {k}
                      </kbd>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
