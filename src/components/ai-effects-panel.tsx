"use client";

import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Scissors, Sun, Cloud, Sparkles, Download } from "lucide-react";

type Props = {
  activeFilePath: string | null;
  disabled: boolean;
};

const SKIES = [
  { id: "golden_sunset", name: "Golden Sunset", gradient: "linear-gradient(180deg, #ff9a8b 0%, #ffd089 100%)" },
  { id: "blue_clear", name: "Clear Blue", gradient: "linear-gradient(180deg, #4facfe 0%, #cdeffd 100%)" },
  { id: "dramatic_storm", name: "Dramatic Storm", gradient: "linear-gradient(180deg, #2c3e50 0%, #6b7c8b 100%)" },
  { id: "pastel_dawn", name: "Pastel Dawn", gradient: "linear-gradient(180deg, #fbc2eb 0%, #a6c1ee 100%)" },
  { id: "starry_night", name: "Starry Night", gradient: "linear-gradient(180deg, #0c1428 0%, #2d3a6b 100%)" },
  { id: "rainbow", name: "Rainbow", gradient: "linear-gradient(180deg, #fbc2eb 0%, #a6c1ee 50%, #d4fc79 100%)" },
];

export default function AiEffectsPanel(props: Props) {
  const [busy, setBusy] = useState<string | null>(null);
  const [result, setResult] = useState<{ kind: string; dataUrl: string } | null>(null);
  const [skyOpen, setSkyOpen] = useState(false);

  const run = async (kind: "bg" | "relight" | "sky", extra?: Record<string, unknown>) => {
    if (!props.activeFilePath) return;
    setBusy(kind);
    setResult(null);
    try {
      const endpoint = kind === "bg" ? "/api/ai/background-remove" : kind === "relight" ? "/api/ai/relight" : "/api/ai/sky-replace";
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ filePath: props.activeFilePath, ...(extra || {}) }),
      });
      const data = await res.json();
      if (data.error) throw new Error(data.error);
      setResult({ kind, dataUrl: data.dataUrl });
    } catch (err) {
      alert("Failed: " + (err instanceof Error ? err.message : "unknown"));
    } finally {
      setBusy(null);
      setSkyOpen(false);
    }
  };

  const download = () => {
    if (!result) return;
    const a = document.createElement("a");
    a.href = result.dataUrl;
    a.download = result.kind + "-result." + (result.dataUrl.includes("image/png") ? "png" : "jpg");
    a.click();
  };

  return (
    <Card className="bg-white/5 border-white/10 p-3 space-y-3">
      <div className="flex items-center gap-2">
        <Sparkles className="w-4 h-4 text-purple-400" />
        <span className="text-xs uppercase tracking-wider text-white/60">AI Effects</span>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <Button
          variant="outline"
          onClick={() => run("bg")}
          disabled={props.disabled || busy !== null}
          className="flex-col h-auto py-3 text-xs"
        >
          {busy === "bg" ? (
            <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin mb-1" />
          ) : (
            <Scissors className="w-4 h-4 mb-1" />
          )}
          {busy === "bg" ? "Removing..." : "Remove BG"}
        </Button>

        <Button
          variant="outline"
          onClick={() => run("relight")}
          disabled={props.disabled || busy !== null}
          className="flex-col h-auto py-3 text-xs"
        >
          {busy === "relight" ? (
            <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin mb-1" />
          ) : (
            <Sun className="w-4 h-4 mb-1" />
          )}
          {busy === "relight" ? "Relighting..." : "Relight"}
        </Button>
      </div>

      <Button
        variant="outline"
        onClick={() => setSkyOpen(!skyOpen)}
        disabled={props.disabled || busy !== null}
        className="w-full"
      >
        <Cloud className="w-4 h-4" />
        {busy === "sky" ? "Replacing sky..." : "Replace Sky"}
      </Button>

      {skyOpen && (
        <div className="grid grid-cols-2 gap-1.5">
          {SKIES.map((s) => (
            <button
              key={s.id}
              onClick={() => run("sky", { skyPreset: s.id })}
              disabled={busy !== null}
              className="text-left rounded border border-white/10 hover:border-purple-500/50 transition-colors p-1.5 bg-white/5 hover:bg-white/10"
            >
              <div className="w-full h-6 rounded mb-1" style={{ background: s.gradient }} />
              <p className="text-[10px] truncate">{s.name}</p>
            </button>
          ))}
        </div>
      )}

      {result && (
        <div className="pt-3 border-t border-white/5 space-y-2">
          <div className="rounded-lg overflow-hidden border border-purple-500/30">
            <img src={result.dataUrl} alt="Result" className="w-full" />
          </div>
          <Button onClick={download} variant="outline" className="w-full">
            <Download className="w-4 h-4" />
            Download Result
          </Button>
        </div>
      )}
    </Card>
  );
}
