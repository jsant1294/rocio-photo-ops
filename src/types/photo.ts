export type CullStatus = "unrated" | "keep" | "maybe" | "reject" | "best";

export type Adjustments = {
  brightness: number;
  contrast: number;
  saturation: number;
  warmth: number;
  blur: number;
  // New in Phase 4.2+:
  // Master "Authentic <-> Editorial" slider position, -50 to +50
  // -50 = very authentic/lifestyle, 0 = neutral, +50 = very editorial/polished
  styleSpectrum: number;
};

export const defaultAdjustments: Adjustments = {
  brightness: 0,
  contrast: 0,
  saturation: 0,
  warmth: 0,
  blur: 0,
  styleSpectrum: 0,
};

export type PhotoMetadata = {
  camera?: string;
  lens?: string;
  iso?: number;
  shutter?: string;
  aperture?: string;
  focalLength?: string;
  dateTaken?: string;
  width?: number;
  height?: number;
};

export type CullReason =
  | "soft_focus"
  | "motion_blur"
  | "eyes_closed"
  | "near_duplicate"
  | "good_sharpness"
  | "good_expression"
  | "good_composition"
  | "best_in_burst"
  | "high_target_score";

export type AiCullResult = {
  score: number;
  suggestedStatus: CullStatus;
  reasons: { code: CullReason; detail?: string }[];
  sharpness: number;
  eyesOpen: number | null;
  similarityHash: string;
  burstGroupId: string | null;
  // For cull-to-target: was this photo selected as part of the target set?
  inTargetSet?: boolean;
};

export type RetouchIntensity = "gentle" | "standard" | "strong";

export type AiRetouchResult = {
  retouchedUrl: string;
  intensity: RetouchIntensity;
  modelUsed: string;
  processedAt: number;
};

export type ColorMatchResult = {
  // Adjustments computed to match the reference's color characteristics
  adjustments: Adjustments;
  referencePhotoId: string;
  referencePhotoName: string;
  appliedAt: number;
};

export type Photo = {
  id: string;
  path: string;
  name: string;
  isRaw: boolean;
  size: number;
  status: CullStatus;
  rating: number;
  adjustments: Adjustments;
  activePreset: string | null;
  metadata: PhotoMetadata | null;
  thumbUrl: string | null;
  previewUrl: string | null;
  aiCull: AiCullResult | null;
  aiRetouch: AiRetouchResult | null;
  aiRetouching: boolean;
  colorMatchedFrom: string | null; // photo ID this was color-matched from
};

export const RAW_EXTENSIONS = [
  "arw", "cr2", "cr3", "nef", "nrw", "raf",
  "orf", "rw2", "dng", "pef", "srw", "x3f",
  "raw", "rwl", "iiq",
];

export const JPEG_EXTENSIONS = ["jpg", "jpeg", "png", "webp", "tiff", "tif"];

export function isRawFile(filename: string): boolean {
  const ext = filename.toLowerCase().split(".").pop() || "";
  return RAW_EXTENSIONS.includes(ext);
}

export function isSupportedImage(filename: string): boolean {
  const ext = filename.toLowerCase().split(".").pop() || "";
  return RAW_EXTENSIONS.includes(ext) || JPEG_EXTENSIONS.includes(ext);
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return bytes + " B";
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB";
  if (bytes < 1024 * 1024 * 1024) return (bytes / 1024 / 1024).toFixed(1) + " MB";
  return (bytes / 1024 / 1024 / 1024).toFixed(2) + " GB";
}

export const CULL_REASON_LABELS: Record<CullReason, string> = {
  soft_focus: "Soft focus",
  motion_blur: "Motion blur",
  eyes_closed: "Eyes closed",
  near_duplicate: "Near duplicate",
  good_sharpness: "Sharp",
  good_expression: "Good expression",
  good_composition: "Good composition",
  best_in_burst: "Best of burst",
  high_target_score: "In target set",
};

// --- Watermark ---
export type WatermarkPosition =
  | "top_left" | "top_right" | "top_center"
  | "bottom_left" | "bottom_right" | "bottom_center"
  | "center" | "smart"; // smart = auto-place in least busy corner

export type WatermarkConfig = {
  enabled: boolean;
  text: string; // e.g. "Rocio Photography Studio"
  imageDataUrl: string | null; // base64 logo
  position: WatermarkPosition;
  opacity: number; // 0-100
  sizePercent: number; // size as % of image width
  color: string; // hex color for text
  shadow: boolean;
};

export const defaultWatermark: WatermarkConfig = {
  enabled: false,
  text: "Rocio Photography Studio",
  imageDataUrl: null,
  position: "bottom_right",
  opacity: 75,
  sizePercent: 12,
  color: "#ffffff",
  shadow: true,
};
