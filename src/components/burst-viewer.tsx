"use client";

import { Button } from "@/components/ui/button";
import { Award, Check, X, Camera } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Photo } from "@/types/photo";

type Props = {
  open: boolean;
  burstPhotos: Photo[];
  activePhotoId: string | null;
  onClose: () => void;
  onMarkBest: (id: string) => void;
  onSelect: (id: string) => void;
};

function thumbForPhoto(photo: Photo): string {
  return "/api/raw/decode?size=preview&path=" + encodeURIComponent(photo.path);
}

export default function BurstViewer(props: Props) {
  if (!props.open || props.burstPhotos.length === 0) return null;

  return (
    <div
      onClick={props.onClose}
      className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-6"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-zinc-900 border border-white/10 rounded-2xl p-6 w-full max-w-5xl max-h-[90vh] shadow-2xl flex flex-col"
      >
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-purple-600/20 flex items-center justify-center">
              <Camera className="w-5 h-5 text-purple-400" />
            </div>
            <div>
              <h2 className="text-lg font-semibold">Burst — {props.burstPhotos.length} photos</h2>
              <p className="text-xs text-white/40">
                Pick the best, others auto-suggest as reject
              </p>
            </div>
          </div>
          <button onClick={props.onClose} className="text-white/40 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="grid gap-3 overflow-y-auto" style={{
          gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
        }}>
          {props.burstPhotos.map((photo) => {
            const isBest = photo.status === "best";
            const isActive = photo.id === props.activePhotoId;
            return (
              <div
                key={photo.id}
                onClick={() => props.onSelect(photo.id)}
                className={cn(
                  "relative rounded-lg overflow-hidden border-2 cursor-pointer transition-all",
                  isBest
                    ? "border-purple-500 ring-2 ring-purple-500/30"
                    : isActive
                    ? "border-white/40"
                    : "border-white/10 hover:border-white/30"
                )}
              >
                <img
                  src={thumbForPhoto(photo)}
                  alt={photo.name}
                  className="w-full aspect-square object-cover"
                  draggable={false}
                />
                {photo.aiCull && (
                  <div className="absolute top-2 left-2 bg-black/70 backdrop-blur px-2 py-0.5 rounded text-[10px] tabular-nums">
                    Score: {photo.aiCull.score}
                  </div>
                )}
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    props.onMarkBest(photo.id);
                  }}
                  className={cn(
                    "absolute bottom-2 right-2 px-2 py-1 rounded text-xs flex items-center gap-1 transition-colors",
                    isBest
                      ? "bg-purple-600 text-white"
                      : "bg-black/70 text-white/80 hover:bg-purple-600 backdrop-blur"
                  )}
                >
                  <Award className="w-3 h-3" />
                  {isBest ? "Best" : "Mark best"}
                </button>
                <div className="absolute bottom-2 left-2 bg-black/70 backdrop-blur px-2 py-0.5 rounded text-[10px] truncate max-w-[140px]">
                  {photo.name}
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-4 pt-4 border-t border-white/5 flex justify-end gap-2">
          <Button onClick={props.onClose}>Done</Button>
        </div>
      </div>
    </div>
  );
}
