"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { FolderOpen, X, Clock } from "lucide-react";

type Props = {
  open: boolean;
  onClose: () => void;
  onSubmit: (folderPath: string) => void;
};

type RecentProject = { path: string; name: string; lastOpened: number };

const SUGGESTED_PATHS = [
  "/Volumes/EOS_DIGITAL/DCIM/100CANON",
  "/Volumes/DevDrive 1/projects/test-shoots",
  "/Users/joselsantiago/Pictures",
  "/Users/joselsantiago/Desktop",
];

const RECENT_KEY = "rocio-recent-projects";

export function getRecentProjects(): RecentProject[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(RECENT_KEY);
    if (!raw) return [];
    return JSON.parse(raw) as RecentProject[];
  } catch { return []; }
}

export function addRecentProject(path: string) {
  if (typeof window === "undefined") return;
  try {
    const name = path.split("/").filter(Boolean).pop() || path;
    const list = getRecentProjects().filter((r) => r.path !== path);
    list.unshift({ path, name, lastOpened: Date.now() });
    localStorage.setItem(RECENT_KEY, JSON.stringify(list.slice(0, 10)));
  } catch {}
}

export default function FolderPicker(props: Props) {
  const [path, setPath] = useState("");
  const [recents, setRecents] = useState<RecentProject[]>([]);

  useEffect(() => {
    if (props.open) setRecents(getRecentProjects());
  }, [props.open]);

  if (!props.open) return null;

  const submit = (p?: string) => {
    const final = (p || path).trim();
    if (!final) return;
    addRecentProject(final);
    props.onSubmit(final);
    setPath("");
  };

  const tryNativePicker = async () => {
    // Use File System Access API where available (Chrome, Edge)
    const w = window as unknown as { showDirectoryPicker?: () => Promise<{ name: string }> };
    if (w.showDirectoryPicker) {
      try {
        const handle = await w.showDirectoryPicker();
        // We can't get a full path from the browser API for security reasons,
        // but we can suggest typing it. Show the folder name as a hint.
        alert(
          'Browser picked: "' + handle.name + '"\n\n' +
          "For security, browsers don't share the full path. " +
          "Please type or paste the full folder path below."
        );
      } catch {
        // user cancelled
      }
    } else {
      alert("Your browser doesn't support the native folder picker. Please paste the path.");
    }
  };

  return (
    <div onClick={props.onClose} className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-6">
      <div onClick={(e) => e.stopPropagation()} className="bg-zinc-900 border border-white/10 rounded-2xl p-6 max-w-lg w-full shadow-2xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-start justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-purple-600/20 flex items-center justify-center">
              <FolderOpen className="w-5 h-5 text-purple-400" />
            </div>
            <div>
              <h2 className="text-lg font-semibold">Open shoot folder</h2>
              <p className="text-xs text-white/40 mt-0.5">Reads RAW files in-place — originals never modified</p>
            </div>
          </div>
          <button onClick={props.onClose} className="text-white/40 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        <label className="block text-sm text-white/60 mb-2">Folder path</label>
        <input
          type="text"
          value={path}
          onChange={(e) => setPath(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter") submit(); }}
          placeholder="/Users/joselsantiago/Pictures/RocioShoot_2026_05"
          className="w-full bg-black/40 border border-white/10 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-purple-500"
          autoFocus
        />

        <button onClick={tryNativePicker} className="mt-2 text-xs text-purple-400 hover:text-purple-300 underline">
          Browse with native picker
        </button>

        {recents.length > 0 && (
          <div className="mt-4">
            <p className="text-xs text-white/40 mb-2 uppercase tracking-wider flex items-center gap-2">
              <Clock className="w-3 h-3" />
              Recent Projects
            </p>
            <div className="space-y-1">
              {recents.map((r) => (
                <button
                  key={r.path}
                  onClick={() => submit(r.path)}
                  className="block w-full text-left hover:bg-white/5 px-2 py-1.5 rounded"
                >
                  <p className="text-sm text-white">{r.name}</p>
                  <p className="text-[10px] text-white/40 font-mono truncate">{r.path}</p>
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="mt-4">
          <p className="text-xs text-white/40 mb-2 uppercase tracking-wider">Quick paths</p>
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
          <Button variant="outline" onClick={props.onClose}>Cancel</Button>
          <Button onClick={() => submit()} disabled={!path.trim()}>Open Folder</Button>
        </div>

        <div className="mt-4 pt-4 border-t border-white/5">
          <p className="text-xs text-white/40">
            <strong className="text-white/60">Tip:</strong> In Finder, right-click any folder and choose &quot;Copy as Pathname&quot; (hold Option), then paste.
          </p>
        </div>
      </div>
    </div>
  );
}
