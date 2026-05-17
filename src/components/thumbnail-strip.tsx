"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { Star, Check, Minus, X, Award } from "lucide-react";
import type { Photo, CullStatus } from "@/types/photo";

function thumbUrl(photo: Photo): string {
  if (photo.isRaw) {
    return "/api/raw/decode?size=thumbnail&path=" + encodeURIComponent(photo.path);
  }
  return "/api/raw/decode?size=thumbnail&path=" + encodeURIComponent(photo.path);
}

const STATUS_BORDER: Record<CullStatus, string> = {
  unrated: "border-transparent",
  keep: "border-emerald-500",
  maybe: "border-amber-500",
  reject: "border-rose-500",
  best: "border-purple-400",
};

const STATUS_ICON: Record<CullStatus, React.ReactNode> = {
  unrated: null,
  keep: <Check className="w-3 h-3 text-emerald-500" />,
  maybe: <Minus className="w-3 h-3 text-amber-500" />,
  reject: <X className="w-3 h-3 text-rose-500" />,
  best: <Award className="w-3 h-3 text-purple-400" />,
};

type Props = {
  photos: Photo[];
  visibleIndices: number[];
  activeIndex: number;
  onSelect: (i: number) => void;
};

export default function ThumbnailStrip(props: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const activeThumbRef = useRef<HTMLButtonElement>(null);

  // Keep active thumb in view
  useEffect(() => {
    if (activeThumbRef.current) {
      activeThumbRef.current.scrollIntoView({
        behavior: "smooth",
        block: "nearest",
        inline: "center",
      });
    }
  }, [props.activeIndex]);

  if (props.photos.length === 0) return null;

  return (
    <div
      ref={containerRef}
      className="flex gap-2 overflow-x-auto pb-2 pt-1"
      style={{ scrollbarWidth: "thin" }}
    >
      {props.visibleIndices.map((idx) => {
        const photo = props.photos[idx];
        const isActive = idx === props.activeIndex;
        return (
          <button
            key={photo.id}
            ref={isActive ? activeThumbRef : undefined}
            onClick={() => props.onSelect(idx)}
            className={cn(
              "relative shrink-0 w-24 h-24 rounded-lg bg-zinc-900 border-2 overflow-hidden transition-all",
              isActive ? "border-purple-500 ring-2 ring-purple-500/30" : STATUS_BORDER[photo.status],
              !isActive && "hover:border-white/30"
            )}
            title={photo.name}
          >
            <img
              src={thumbUrl(photo)}
              alt={photo.name}
              loading="lazy"
              className="w-full h-full object-cover"
              draggable={false}
            />
            {photo.status !== "unrated" && (
              <div className="absolute top-1 right-1 bg-black/70 backdrop-blur-sm rounded-full p-0.5">
                {STATUS_ICON[photo.status]}
              </div>
            )}
            {photo.rating > 0 && (
              <div className="absolute bottom-1 left-1 flex items-center gap-0.5 bg-black/70 backdrop-blur-sm rounded px-1 py-0.5">
                <Star className="w-2.5 h-2.5 text-amber-400 fill-amber-400" />
                <span className="text-[10px] text-white">{photo.rating}</span>
              </div>
            )}
            {photo.isRaw && (
              <div className="absolute bottom-1 right-1 bg-purple-600/80 backdrop-blur-sm rounded px-1 py-0.5">
                <span className="text-[8px] font-semibold text-white tracking-wider">RAW</span>
              </div>
            )}
          </button>
        );
      })}
    </div>
  );
}
