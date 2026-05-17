"use client";

import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { Check, Minus, X, Award, Sparkles, AlertCircle } from "lucide-react";
import { CULL_REASON_LABELS, type AiCullResult, type CullStatus } from "@/types/photo";

const STATUS_ICON: Record<CullStatus, React.ReactNode> = {
  unrated: <span className="text-white/40">—</span>,
  keep: <Check className="w-3.5 h-3.5 text-emerald-400" />,
  maybe: <Minus className="w-3.5 h-3.5 text-amber-400" />,
  reject: <X className="w-3.5 h-3.5 text-rose-400" />,
  best: <Award className="w-3.5 h-3.5 text-purple-400" />,
};

const STATUS_LABEL: Record<CullStatus, string> = {
  unrated: "Unrated",
  keep: "Keep",
  maybe: "Maybe",
  reject: "Reject",
  best: "Best",
};

type Props = {
  aiCull: AiCullResult | null;
  currentStatus: CullStatus;
  onAccept: () => void;
};

export default function AiCullPanel(props: Props) {
  if (!props.aiCull) {
    return (
      <Card className="bg-white/5 border-white/10 p-4">
        <div className="flex items-center gap-2 text-xs text-white/40">
          <Sparkles className="w-4 h-4" />
          <span>Run AI Cull to analyze this photo</span>
        </div>
      </Card>
    );
  }

  const cull = props.aiCull;
  const scoreColor =
    cull.score >= 70 ? "text-emerald-400" :
    cull.score >= 45 ? "text-amber-400" :
    "text-rose-400";

  const matchesCurrent = cull.suggestedStatus === props.currentStatus;

  return (
    <Card className="bg-white/5 border-white/10 p-4 space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-purple-400" />
          <span className="text-xs uppercase tracking-wider text-white/60">AI Cull Score</span>
        </div>
        <span className={cn("text-2xl font-bold tabular-nums", scoreColor)}>
          {cull.score}
        </span>
      </div>

      {/* Suggested status */}
      <div className="flex items-center justify-between p-2 rounded-lg bg-black/30 border border-white/5">
        <div className="flex items-center gap-2">
          {STATUS_ICON[cull.suggestedStatus]}
          <span className="text-xs text-white/80">
            Suggests: <strong>{STATUS_LABEL[cull.suggestedStatus]}</strong>
          </span>
        </div>
        {!matchesCurrent && (
          <button
            onClick={props.onAccept}
            className="text-xs px-2 py-1 rounded bg-purple-500/20 text-purple-300 hover:bg-purple-500/30 transition-colors"
          >
            Accept
          </button>
        )}
        {matchesCurrent && (
          <span className="text-[10px] text-emerald-400">✓ Matches</span>
        )}
      </div>

      {/* Reasons */}
      {cull.reasons.length > 0 && (
        <div>
          <p className="text-[10px] uppercase tracking-wider text-white/40 mb-1.5">
            Reasons
          </p>
          <div className="space-y-1">
            {cull.reasons.map((r, i) => {
              const isPositive = r.code.startsWith("good_") || r.code === "best_in_burst";
              return (
                <div
                  key={i}
                  className={cn(
                    "flex items-start gap-2 text-xs",
                    isPositive ? "text-emerald-400/80" : "text-amber-400/80"
                  )}
                >
                  {isPositive ? (
                    <Check className="w-3 h-3 mt-0.5 shrink-0" />
                  ) : (
                    <AlertCircle className="w-3 h-3 mt-0.5 shrink-0" />
                  )}
                  <div>
                    <span>{CULL_REASON_LABELS[r.code]}</span>
                    {r.detail && <span className="text-white/40 ml-1">— {r.detail}</span>}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Technical details */}
      <div className="pt-2 border-t border-white/5 flex items-center justify-between text-[10px] text-white/40">
        <span>Sharpness: {cull.sharpness}/100</span>
        {cull.burstGroupId && (
          <span className="text-purple-400/60">In burst</span>
        )}
      </div>
    </Card>
  );
}
