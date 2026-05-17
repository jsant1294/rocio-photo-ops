"use client";

import { cn } from "@/lib/utils";
import type { CullStatus } from "@/types/photo";
import { Check, Minus, X, Award, Layers } from "lucide-react";

type Counts = {
  keep: number;
  maybe: number;
  reject: number;
  best: number;
  unrated: number;
  total: number;
};

type Props = {
  filter: CullStatus | "all";
  setFilter: (f: CullStatus | "all") => void;
  counts: Counts;
};

export default function FilterBar(props: Props) {
  const items: {
    key: CullStatus | "all";
    label: string;
    count: number;
    color: string;
    icon?: React.ReactNode;
  }[] = [
    { key: "all", label: "All", count: props.counts.total, color: "text-white/80", icon: <Layers className="w-3 h-3" /> },
    { key: "keep", label: "Keep", count: props.counts.keep, color: "text-emerald-400", icon: <Check className="w-3 h-3" /> },
    { key: "maybe", label: "Maybe", count: props.counts.maybe, color: "text-amber-400", icon: <Minus className="w-3 h-3" /> },
    { key: "reject", label: "Reject", count: props.counts.reject, color: "text-rose-400", icon: <X className="w-3 h-3" /> },
    { key: "best", label: "Best", count: props.counts.best, color: "text-purple-400", icon: <Award className="w-3 h-3" /> },
  ];

  return (
    <div className="flex items-center gap-1 bg-white/5 rounded-lg p-1">
      {items.map((it) => (
        <button
          key={it.key}
          onClick={() => props.setFilter(it.key)}
          className={cn(
            "flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors",
            props.filter === it.key
              ? "bg-white/10 " + it.color
              : "text-white/50 hover:text-white/80 hover:bg-white/5"
          )}
        >
          {it.icon}
          <span>{it.label}</span>
          <span className="text-white/40 tabular-nums">{it.count}</span>
        </button>
      ))}
    </div>
  );
}
