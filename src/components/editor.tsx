"use client";

import {
  useState,
  useRef,
  useEffect,
  useCallback,
  MouseEvent,
  TouchEvent,
} from "react";
import { cn } from "@/lib/utils";
import type { Adjustments, Photo } from "@/types/photo";
import { Sparkles, Palette } from "lucide-react";

/** Expand style spectrum into adjustment deltas (must match server-side expansion). */
function expandStyle(a: Adjustments): Adjustments {
  if (a.styleSpectrum === 0) return a;
  const s = a.styleSpectrum / 50;
  return {
    ...a,
    brightness: a.brightness + s * 2,
    contrast: a.contrast + s * 10,
    saturation: a.saturation + s * 8,
    warmth: a.warmth - s * 3,
    blur: Math.max(0, a.blur + (s > 0 ? s * 3 : 0)),
  };
}

export function buildFilter(adj: Adjustments): string {
  const a = expandStyle(adj);
  const brightness = 1 + a.brightness / 100;
  const contrast = 1 + a.contrast / 100;
  const saturation = 1 + a.saturation / 100;
  const hueRotate = a.warmth * 0.3;
  const blur = a.blur * 0.05;
  return (
    "brightness(" +
    brightness +
    ") contrast(" +
    contrast +
    ") saturate(" +
    saturation +
    ") hue-rotate(" +
    hueRotate +
    "deg) blur(" +
    blur +
    "px)"
  );
}

function previewUrlFor(photo: Photo): string {
  if (photo.isRaw) {
    return "/api/raw/decode?size=preview&path=" + encodeURIComponent(photo.path);
  }
  return "/api/file?path=" + encodeURIComponent(photo.path);
}

type EditorProps = {
  photo: Photo | null;
  isReference: boolean;
  onFolderRequest: () => void;
};

export default function Editor(props: EditorProps) {
  const [sliderPos, setSliderPos] = useState(50);
  const [loading, setLoading] = useState(false);
  const [previewSrc, setPreviewSrc] = useState<string | null>(null);
  const compareRef = useRef<HTMLDivElement>(null);

  const handleMove = useCallback((clientX: number) => {
    if (!compareRef.current) return;
    const rect = compareRef.current.getBoundingClientRect();
    const x = clientX - rect.left;
    const percent = Math.max(0, Math.min(100, (x / rect.width) * 100));
    setSliderPos(percent);
  }, []);

  const onMouseMove = (e: MouseEvent<HTMLDivElement>) => {
    if (e.buttons !== 1) return;
    handleMove(e.clientX);
  };

  const onTouchMove = (e: TouchEvent<HTMLDivElement>) => {
    handleMove(e.touches[0].clientX);
  };

  useEffect(() => {
    if (!props.photo) {
      setPreviewSrc(null);
      return;
    }
    const url = previewUrlFor(props.photo);
    setLoading(true);
    setPreviewSrc(url);
    setSliderPos(50);
  }, [props.photo?.id]);

  if (!props.photo) {
    return (
      <div
        onClick={props.onFolderRequest}
        className="relative flex-1 rounded-2xl overflow-hidden border-2 border-dashed border-white/10 bg-zinc-900/40 select-none min-h-[500px] flex flex-col items-center justify-center gap-4 cursor-pointer hover:bg-zinc-900/60 hover:border-purple-500/50 transition-colors"
      >
        <div className="w-20 h-20 rounded-full bg-white/5 border border-white/10 flex items-center justify-center">
          <svg width="36" height="36" viewBox="0 0 24 24" fill="none" className="text-purple-400">
            <path
              d="M3 7C3 5.89543 3.89543 5 5 5H9L11 7H19C20.1046 7 21 7.89543 21 9V17C21 18.1046 20.1046 19 19 19H5C3.89543 19 3 18.1046 3 17V7Z"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>
        <div className="text-center">
          <p className="text-base font-medium">Open a shoot folder</p>
          <p className="text-sm text-white/40 mt-1">
            Click to choose a folder of RAW or JPEG files
          </p>
        </div>
      </div>
    );
  }

  const filter = buildFilter(props.photo.adjustments);
  const aiRetouchedSrc = props.photo.aiRetouch?.retouchedUrl || null;
  const afterSrc = aiRetouchedSrc || previewSrc;
  const beforeSrc = previewSrc;

  return (
    <div
      ref={compareRef}
      onMouseMove={onMouseMove}
      onTouchMove={onTouchMove}
      className="relative flex-1 rounded-2xl overflow-hidden border border-white/10 bg-black select-none cursor-ew-resize min-h-[500px]"
    >
      {afterSrc && beforeSrc ? (
        <>
          <img
            src={afterSrc}
            alt="After"
            className="absolute inset-0 w-full h-full object-contain"
            style={{ filter }}
            draggable={false}
            onLoad={() => setLoading(false)}
            onError={() => setLoading(false)}
          />
          <div
            className="absolute inset-0 overflow-hidden"
            style={{ clipPath: "inset(0 " + (100 - sliderPos) + "% 0 0)" }}
          >
            <img
              src={beforeSrc}
              alt="Before"
              className="absolute inset-0 w-full h-full object-contain"
              draggable={false}
            />
          </div>
        </>
      ) : null}

      {loading && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/50 backdrop-blur-sm z-20">
          <div className="flex flex-col items-center gap-3">
            <div className="w-8 h-8 border-2 border-purple-500 border-t-transparent rounded-full animate-spin" />
            <p className="text-sm text-white/80">
              {props.photo.isRaw ? "Decoding RAW..." : "Loading..."}
            </p>
          </div>
        </div>
      )}

      {props.photo.aiRetouching && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/50 backdrop-blur-sm z-20">
          <div className="flex flex-col items-center gap-3 bg-zinc-900/90 border border-purple-500/30 rounded-2xl px-8 py-6">
            <div className="w-10 h-10 border-2 border-purple-500 border-t-transparent rounded-full animate-spin" />
            <div className="text-center">
              <div className="flex items-center gap-2 justify-center mb-1">
                <Sparkles className="w-4 h-4 text-purple-400" />
                <p className="text-sm text-white font-medium">AI processing...</p>
              </div>
              <p className="text-xs text-white/60">Face restoration via Replicate</p>
              <p className="text-[10px] text-white/40 mt-1">Usually 8-15 seconds</p>
            </div>
          </div>
        </div>
      )}

      <div className="absolute top-4 left-4 bg-black/60 backdrop-blur px-3 py-1 rounded-full text-xs font-medium tracking-wider z-10">
        BEFORE
      </div>
      <div className="absolute top-4 right-4 bg-purple-600 px-3 py-1 rounded-full text-xs font-medium tracking-wider z-10 flex items-center gap-1.5">
        {aiRetouchedSrc && <Sparkles className="w-3 h-3" />}
        AFTER
      </div>

      {aiRetouchedSrc && (
        <div className="absolute top-14 right-4 bg-purple-500/20 backdrop-blur border border-purple-500/30 px-2 py-0.5 rounded text-[10px] tracking-wider z-10 text-purple-200">
          AI: {props.photo.aiRetouch?.intensity}
        </div>
      )}

      {props.isReference && (
        <div className="absolute top-14 left-4 bg-amber-500/30 backdrop-blur border border-amber-500/50 px-2 py-0.5 rounded text-[10px] tracking-wider z-10 text-amber-200 flex items-center gap-1">
          <Palette className="w-2.5 h-2.5" />
          COLOR REFERENCE
        </div>
      )}

      {props.photo.colorMatchedFrom && !props.isReference && (
        <div className="absolute top-14 left-4 bg-amber-500/20 backdrop-blur border border-amber-500/30 px-2 py-0.5 rounded text-[10px] tracking-wider z-10 text-amber-200 flex items-center gap-1">
          <Palette className="w-2.5 h-2.5" />
          MATCHED
        </div>
      )}

      <div
        className="absolute top-0 bottom-0 w-0.5 bg-white pointer-events-none z-10"
        style={{ left: sliderPos + "%" }}
      >
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white flex items-center justify-center shadow-2xl">
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
            <path d="M6 4L2 8L6 12" stroke="black" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M10 4L14 8L10 12" stroke="black" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
      </div>
    </div>
  );
}
