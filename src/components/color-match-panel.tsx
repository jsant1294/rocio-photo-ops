"use client";

import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Palette, X, Check } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Photo } from "@/types/photo";

type Props = {
  referencePhoto: Photo | null;
  activePhoto: Photo | null;
  isMatching: boolean;
  onSetReference: () => void;
  onClearReference: () => void;
  onMatchCurrent: () => void;
  onMatchAll: () => void;
};

function thumbForPhoto(photo: Photo): string {
  return "/api/raw/decode?size=thumbnail&path=" + encodeURIComponent(photo.path);
}

export default function ColorMatchPanel(props: Props) {
  const hasRef = !!props.referencePhoto;
  const isReference = props.referencePhoto?.id === props.activePhoto?.id;

  return (
    <Card className="bg-white/5 border-white/10 p-3 space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Palette className="w-4 h-4 text-purple-400" />
          <span className="text-xs uppercase tracking-wider text-white/60">Color Match</span>
        </div>
        {hasRef && (
          <button
            onClick={props.onClearReference}
            className="text-white/40 hover:text-white text-xs"
            title="Clear reference"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {hasRef ? (
        <>
          <div className="flex gap-2 items-center">
            <img
              src={thumbForPhoto(props.referencePhoto!)}
              alt="Reference"
              className="w-14 h-14 rounded border-2 border-purple-500 object-cover"
            />
            <div className="flex-1 min-w-0">
              <p className="text-[10px] text-white/40 uppercase tracking-wider">Reference</p>
              <p className="text-xs text-white/80 truncate">{props.referencePhoto!.name}</p>
            </div>
          </div>

          {isReference ? (
            <p className="text-xs text-white/40 italic">This photo is the reference</p>
          ) : (
            <div className="space-y-1.5">
              <Button
                variant="outline"
                onClick={props.onMatchCurrent}
                disabled={props.isMatching || !props.activePhoto}
                className="w-full"
              >
                {props.isMatching ? (
                  <>
                    <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    Matching...
                  </>
                ) : (
                  <>
                    <Check className="w-3.5 h-3.5" />
                    Match this photo
                  </>
                )}
              </Button>
              <Button
                onClick={props.onMatchAll}
                disabled={props.isMatching}
                className="w-full"
              >
                <Palette className="w-3.5 h-3.5" />
                Match all photos
              </Button>
            </div>
          )}
        </>
      ) : (
        <>
          <p className="text-xs text-white/50 leading-relaxed">
            Pick a hero photo as reference, then match the rest of the shoot to its color feel.
          </p>
          <Button
            variant="outline"
            onClick={props.onSetReference}
            disabled={!props.activePhoto}
            className="w-full"
          >
            <Palette className="w-3.5 h-3.5" />
            Use current as reference
          </Button>
        </>
      )}
    </Card>
  );
}
