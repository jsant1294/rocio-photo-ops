"use client";

import { cn } from "@/lib/utils";
import { Check, Minus, X, Award } from "lucide-react";
import type { CullStatus } from "@/types/photo";

type Props = {
  status: CullStatus;
  onChange: (s: CullStatus) => void;
  disabled?: boolean;
};

export default function CullButtons(props: Props) {
  const items: { key: CullStatus; label: string; icon: React.ReactNode; activeBg: string; activeText: string; shortcut: string }[] = [
    {
      key: "keep",
      label: "Keep",
      icon: <Check className="w-3.5 h-3.5" />,
      activeBg: "bg-emerald-500/20 border-emerald-500",
      activeText: "text-emerald-300",
      shortcut: "K",
    },
    {
      key: "maybe",
      label: "Maybe",
      icon: <Minus className="w-3.5 h-3.5" />,
      activeBg: "bg-amber-500/20 border-amber-500",
      activeText: "text-amber-300",
      shortcut: "M",
    },
    {
      key: "reject",
      label: "Reject",
      icon: <X className="w-3.5 h-3.5" />,
      activeBg: "bg-rose-500/20 border-rose-500",
      activeText: "text-rose-300",
      shortcut: "R",
    },
    {
      key: "best",
      label: "Best",
      icon: <Award className="w-3.5 h-3.5" />,
      activeBg: "bg-purple-500/20 border-purple-500",
      activeText: "text-purple-300",
      shortcut: "B",
    },
  ];

  return (
    <div className="grid grid-cols-4 gap-1">
      {items.map((it) => {
        const active = props.status === it.key;
        return (
          <button
            key={it.key}
            disabled={props.disabled}
            onClick={() => props.onChange(active ? "unrated" : it.key)}
            className={cn(
              "flex flex-col items-center gap-1 py-2 rounded-lg border transition-colors text-xs",
              active
                ? it.activeBg + " " + it.activeText
                : "bg-white/5 border-white/10 text-white/60 hover:bg-white/10 hover:text-white",
              props.disabled && "opacity-50 cursor-not-allowed hover:bg-white/5 hover:text-white/60"
            )}
            title={it.label + " (" + it.shortcut + ")"}
          >
            {it.icon}
            <span>{it.label}</span>
          </button>
        );
      })}
    </div>
  );
}
