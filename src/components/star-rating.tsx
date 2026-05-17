"use client";

import { Star } from "lucide-react";
import { cn } from "@/lib/utils";

type Props = {
  value: number;
  onChange: (v: number) => void;
  disabled?: boolean;
};

export default function StarRating(props: Props) {
  return (
    <div className="flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((n) => {
        const filled = n <= props.value;
        return (
          <button
            key={n}
            disabled={props.disabled}
            onClick={() => props.onChange(props.value === n ? 0 : n)}
            className={cn(
              "p-0.5 transition-transform hover:scale-110",
              props.disabled && "opacity-50 cursor-not-allowed hover:scale-100"
            )}
          >
            <Star
              className={cn(
                "w-4 h-4",
                filled
                  ? "fill-amber-400 text-amber-400"
                  : "text-white/30 hover:text-white/60"
              )}
            />
          </button>
        );
      })}
    </div>
  );
}
