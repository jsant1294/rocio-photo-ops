"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { FolderOpen, X } from "lucide-react";

type Props = {
  open: boolean;
  onClose: () => void;
  onSubmit: (folderPath: string) => void;
};

const SUGGESTED_PATHS = [
  "/Volumes/DevDrive 1/projects/rocio-photo-ops/test-shoots",
  "/Users/joselsantiago/Desktop",
  "/Users/joselsantiago/Pictures",
];

export default function FolderPicker(props: Props) {
  const [path, setPath] = useState("");

  if (!props.open) return null;

  const submit = () => {
    if (path.trim()) {
      props.onSubmit(path.trim());
      setPath("");
    }
  };

  return (
    <div
      onClick={props.onClose}
      className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-6"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-zinc-900 border border-white/10 rounded-2xl p-6 max-w-lg w-full shadow-2xl"
      >
        <div className="flex items-start justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-purple-600/20 flex items-center justify-center">
              <FolderOpen className="w-5 h-5 text-purple-400" />
            </div>
            <div>
              <h2 className="text-lg font-semibold">Open shoot folder</h2>
              <p className="text-xs text-white/40 mt-0.5">
                Reads RAW files in-place — originals are never modified
              </p>
            </div>
          </div>
          <button
            onClick={props.onClose}
            className="text-white/40 hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <label className="block text-sm text-white/60 mb-2">Folder path</label>
        <input
          type="text"
          value={path}
          onChange={(e) => setPath(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") submit();
          }}
          placeholder="/Users/joselsantiago/Pictures/RocioShoot_2026_05"
          className="w-full bg-black/40 border border-white/10 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-purple-500"
          autoFocus
        />

        <div className="mt-4">
          <p className="text-xs text-white/40 mb-2 uppercase tracking-wider">
            Quick paths
          </p>
          <div className="space-y-1">
            {SUGGESTED_PATHS.map((p) => (
              <button
                key={p}
                onClick={() => setPath(p)}
                className="block w-full text-left text-xs text-white/60 hover:text-white hover:bg-white/5 px-2 py-1.5 rounded font-mono truncate"
              >
                {p}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-6 flex justify-end gap-2">
          <Button variant="outline" onClick={props.onClose}>
            Cancel
          </Button>
          <Button onClick={submit} disabled={!path.trim()}>
            Open Folder
          </Button>
        </div>

        <div className="mt-4 pt-4 border-t border-white/5">
          <p className="text-xs text-white/40">
            <strong className="text-white/60">Tip:</strong> In Finder, right-click any
            folder and choose &quot;Copy as Pathname&quot; (hold Option), then paste it here.
          </p>
        </div>
      </div>
    </div>
  );
}
