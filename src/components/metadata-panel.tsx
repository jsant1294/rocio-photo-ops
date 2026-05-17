"use client";

import { Card } from "@/components/ui/card";
import { Camera, Aperture, Zap, Sun, Calendar, Maximize2 } from "lucide-react";
import type { PhotoMetadata } from "@/types/photo";

type Props = {
  metadata: PhotoMetadata | null;
  fileName: string;
  fileSize: number;
};

function formatSize(bytes: number): string {
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(0) + " KB";
  return (bytes / 1024 / 1024).toFixed(1) + " MB";
}

function formatDate(iso: string | undefined): string | undefined {
  if (!iso) return undefined;
  try {
    return new Date(iso).toLocaleString();
  } catch {
    return iso;
  }
}

export default function MetadataPanel(props: Props) {
  if (!props.metadata) {
    return (
      <Card className="bg-white/5 border-white/10 p-4">
        <p className="text-xs text-white/40">Loading metadata...</p>
      </Card>
    );
  }

  const m = props.metadata;
  const rows: { icon: React.ReactNode; label: string; value: string | undefined }[] = [
    { icon: <Camera className="w-3 h-3" />, label: "Camera", value: m.camera },
    { icon: <Maximize2 className="w-3 h-3" />, label: "Lens", value: m.lens },
    { icon: <Aperture className="w-3 h-3" />, label: "Aperture", value: m.aperture },
    { icon: <Zap className="w-3 h-3" />, label: "Shutter", value: m.shutter },
    { icon: <Sun className="w-3 h-3" />, label: "ISO", value: m.iso?.toString() },
    { icon: <Maximize2 className="w-3 h-3" />, label: "Focal", value: m.focalLength },
    {
      icon: <Maximize2 className="w-3 h-3" />,
      label: "Size",
      value: m.width && m.height ? m.width + " × " + m.height : undefined,
    },
    { icon: <Calendar className="w-3 h-3" />, label: "Taken", value: formatDate(m.dateTaken) },
  ].filter((r) => r.value);

  return (
    <Card className="bg-white/5 border-white/10 p-4 space-y-2">
      <div className="flex items-center justify-between pb-2 border-b border-white/5">
        <p className="text-xs text-white/40 uppercase tracking-wider">EXIF Metadata</p>
        <p className="text-xs text-white/40">{formatSize(props.fileSize)}</p>
      </div>
      {rows.length === 0 ? (
        <p className="text-xs text-white/40">No EXIF data available</p>
      ) : (
        rows.map((r) => (
          <div key={r.label} className="flex items-center justify-between text-xs">
            <div className="flex items-center gap-2 text-white/50">
              {r.icon}
              <span>{r.label}</span>
            </div>
            <span className="text-white/90 font-mono text-[11px] truncate ml-2 max-w-[160px]" title={r.value}>
              {r.value}
            </span>
          </div>
        ))
      )}
    </Card>
  );
}
