import type { Adjustments, RetouchIntensity, CullReason } from "@/types/photo";

export type ShootModeId =
  | "general"
  | "maternity"
  | "newborn"
  | "cake_smash"
  | "family"
  | "headshot"
  | "quinceanera";

export type CullPriority = {
  // Weights determine how much each factor matters for this mode.
  // 0 = ignored, 1 = matters, 2 = critical
  sharpness: 0 | 1 | 2;
  eyesOpen: 0 | 1 | 2; // 0 means closed eyes are OK (e.g. newborn, maternity)
  expression: 0 | 1 | 2;
  composition: 0 | 1 | 2;
  duplicateTolerance: "low" | "medium" | "high"; // high = many similar shots OK (newborn)
};

export type Preset = {
  id: string;
  name: string;
  description: string;
  adjustments: Adjustments;
  gradient?: string; // CSS gradient for the preset card visual
};

export type ShootMode = {
  id: ShootModeId;
  name: string;
  nameEs: string; // Spanish name
  emoji: string;
  description: string;
  cullPriorities: CullPriority;
  presets: Preset[];
  defaultRetouchIntensity: RetouchIntensity;
  retouchDefaults: {
    skinSmoothing: number; // 0-20
    eyeEnhancement: boolean;
    teethWhitening: boolean;
    backgroundEnhancement: boolean;
    strayHairRemoval: boolean;
  };
  // Tags used for AI auto-detection from photos
  detectionHints: string[];
};

// --- Maternity ---
const MATERNITY: ShootMode = {
  id: "maternity",
  name: "Maternity",
  nameEs: "Maternidad",
  emoji: "🤰",
  description: "Ethereal, golden, tender — the bump is the subject",
  cullPriorities: {
    sharpness: 1,
    eyesOpen: 0, // closed eyes can be beautiful in maternity
    expression: 2,
    composition: 2,
    duplicateTolerance: "medium",
  },
  presets: [
    {
      id: "rocio_golden_glow",
      name: "Rocio Golden Glow",
      description: "Her signature maternity look",
      adjustments: {
        brightness: 8,
        contrast: 6,
        saturation: 3,
        warmth: 22,
        blur: 2,
      },
      gradient: "linear-gradient(135deg, #f9d976 0%, #f39f86 100%)",
    },
    {
      id: "rocio_soft_film",
      name: "Rocio Soft Film",
      description: "Ethereal fade, soft warm grain",
      adjustments: {
        brightness: 5,
        contrast: -8,
        saturation: -5,
        warmth: 15,
        blur: 3,
      },
      gradient: "linear-gradient(135deg, #e9d4b1 0%, #d4a574 100%)",
    },
    {
      id: "rocio_editorial_mother",
      name: "Rocio Editorial",
      description: "High-contrast B&W maternity",
      adjustments: {
        brightness: 0,
        contrast: 25,
        saturation: -100,
        warmth: 0,
        blur: 0,
      },
      gradient: "linear-gradient(135deg, #2c3e50 0%, #ffffff 100%)",
    },
    {
      id: "rocio_studio_pastel",
      name: "Rocio Studio Pastel",
      description: "For indoor studio shoots",
      adjustments: {
        brightness: 10,
        contrast: 5,
        saturation: -8,
        warmth: 12,
        blur: 1,
      },
      gradient: "linear-gradient(135deg, #ffd3c1 0%, #f5e1da 100%)",
    },
  ],
  defaultRetouchIntensity: "standard",
  retouchDefaults: {
    skinSmoothing: 12,
    eyeEnhancement: true,
    teethWhitening: false,
    backgroundEnhancement: true,
    strayHairRemoval: true,
  },
  detectionHints: ["pregnant", "maternity", "bump", "expecting"],
};

// --- Newborn ---
const NEWBORN: ShootMode = {
  id: "newborn",
  name: "Newborn",
  nameEs: "Recién Nacido",
  emoji: "👶",
  description: "Tiny, sleepy, delicate — preserve natural softness",
  cullPriorities: {
    sharpness: 2,
    eyesOpen: 0, // newborns have eyes closed almost always
    expression: 0,
    composition: 1,
    duplicateTolerance: "high", // many similar shots of sleeping baby are fine
  },
  presets: [
    {
      id: "rocio_newborn_pastel",
      name: "Rocio Newborn Pastel",
      description: "Cream, peach, sage — soft warm",
      adjustments: {
        brightness: 12,
        contrast: -10,
        saturation: -12,
        warmth: 10,
        blur: 1,
      },
      gradient: "linear-gradient(135deg, #ffe5d9 0%, #f5d8c8 100%)",
    },
    {
      id: "rocio_earth_wrapped",
      name: "Rocio Earth Wrapped",
      description: "For earth-tone wrapped baby",
      adjustments: {
        brightness: 3,
        contrast: 5,
        saturation: -3,
        warmth: 18,
        blur: 0,
      },
      gradient: "linear-gradient(135deg, #c4a484 0%, #8b6f47 100%)",
    },
    {
      id: "rocio_pure_soft",
      name: "Rocio Pure Soft",
      description: "True-to-skin minimal",
      adjustments: {
        brightness: 5,
        contrast: -5,
        saturation: 0,
        warmth: 5,
        blur: 0,
      },
      gradient: "linear-gradient(135deg, #f5f0e8 0%, #e8dfd2 100%)",
    },
    {
      id: "rocio_tiny_details",
      name: "Rocio Tiny Details",
      description: "Slight sharpness for hands, feet, eyelashes",
      adjustments: {
        brightness: 5,
        contrast: 15,
        saturation: -5,
        warmth: 8,
        blur: 0,
      },
      gradient: "linear-gradient(135deg, #e0d4c2 0%, #c4a484 100%)",
    },
  ],
  defaultRetouchIntensity: "gentle",
  retouchDefaults: {
    skinSmoothing: 4, // very light — newborn skin is beautiful
    eyeEnhancement: false,
    teethWhitening: false,
    backgroundEnhancement: false,
    strayHairRemoval: false,
  },
  detectionHints: ["newborn", "infant", "baby", "swaddled"],
};

// --- Cake Smash ---
const CAKE_SMASH: ShootMode = {
  id: "cake_smash",
  name: "Cake Smash",
  nameEs: "Cake Smash",
  emoji: "🍰",
  description: "Joyful chaos — peak emotion, vivid color",
  cullPriorities: {
    sharpness: 1,
    eyesOpen: 2,
    expression: 2, // emotion is everything
    composition: 1,
    duplicateTolerance: "low",
  },
  presets: [
    {
      id: "rocio_smash_joy",
      name: "Rocio Smash & Joy",
      description: "Vivid color pop, cake colors sing",
      adjustments: {
        brightness: 8,
        contrast: 12,
        saturation: 25,
        warmth: 10,
        blur: 0,
      },
      gradient: "linear-gradient(135deg, #ff6b9d 0%, #ffc371 100%)",
    },
    {
      id: "rocio_sweet_soft",
      name: "Rocio Sweet & Soft",
      description: "For after-bath portraits",
      adjustments: {
        brightness: 10,
        contrast: 5,
        saturation: 8,
        warmth: 18,
        blur: 2,
      },
      gradient: "linear-gradient(135deg, #fbb6ce 0%, #faf089 100%)",
    },
    {
      id: "rocio_confetti_pop",
      name: "Rocio Confetti Pop",
      description: "For balloon and confetti shots",
      adjustments: {
        brightness: 5,
        contrast: 15,
        saturation: 30,
        warmth: 5,
        blur: 0,
      },
      gradient: "linear-gradient(135deg, #ff79c6 0%, #50fa7b 50%, #f1fa8c 100%)",
    },
  ],
  defaultRetouchIntensity: "gentle",
  retouchDefaults: {
    skinSmoothing: 3,
    eyeEnhancement: true,
    teethWhitening: false,
    backgroundEnhancement: true,
    strayHairRemoval: false,
  },
  detectionHints: ["cake", "smash", "birthday", "frosting"],
};

// --- Family ---
const FAMILY: ShootMode = {
  id: "family",
  name: "Family Portrait",
  nameEs: "Retrato Familiar",
  emoji: "👨‍👩‍👧‍👦",
  description: "Everyone looking, everyone smiling, in one frame",
  cullPriorities: {
    sharpness: 2,
    eyesOpen: 2, // critical for groups
    expression: 2,
    composition: 2,
    duplicateTolerance: "low",
  },
  presets: [
    {
      id: "rocio_family_warm",
      name: "Rocio Family Warm",
      description: "Balanced warmth, natural skin",
      adjustments: {
        brightness: 5,
        contrast: 8,
        saturation: 5,
        warmth: 12,
        blur: 0,
      },
      gradient: "linear-gradient(135deg, #ffa07a 0%, #87ceeb 100%)",
    },
    {
      id: "rocio_lifestyle_doc",
      name: "Rocio Lifestyle",
      description: "Documentary natural color",
      adjustments: {
        brightness: 3,
        contrast: 5,
        saturation: 0,
        warmth: 5,
        blur: 0,
      },
      gradient: "linear-gradient(135deg, #b4a574 0%, #8b7355 100%)",
    },
    {
      id: "rocio_studio_portrait",
      name: "Rocio Studio Portrait",
      description: "Clean backdrop optimized",
      adjustments: {
        brightness: 5,
        contrast: 10,
        saturation: 3,
        warmth: 8,
        blur: 0,
      },
      gradient: "linear-gradient(135deg, #d3d3d3 0%, #ffffff 100%)",
    },
    {
      id: "rocio_holiday_bright",
      name: "Rocio Holiday Bright",
      description: "For Christmas / holiday sessions",
      adjustments: {
        brightness: 8,
        contrast: 12,
        saturation: 15,
        warmth: 15,
        blur: 0,
      },
      gradient: "linear-gradient(135deg, #c0392b 0%, #27ae60 100%)",
    },
  ],
  defaultRetouchIntensity: "standard",
  retouchDefaults: {
    skinSmoothing: 8,
    eyeEnhancement: true,
    teethWhitening: true,
    backgroundEnhancement: true,
    strayHairRemoval: true,
  },
  detectionHints: ["family", "group", "parents", "kids"],
};

// --- Headshot ---
const HEADSHOT: ShootMode = {
  id: "headshot",
  name: "Headshot",
  nameEs: "Foto de Perfil",
  emoji: "💼",
  description: "Professional, clean, sharp on the eyes",
  cullPriorities: {
    sharpness: 2,
    eyesOpen: 2,
    expression: 2,
    composition: 2,
    duplicateTolerance: "low",
  },
  presets: [
    {
      id: "rocio_executive",
      name: "Rocio Executive",
      description: "Clean, sharp eyes, neutral",
      adjustments: {
        brightness: 5,
        contrast: 12,
        saturation: 3,
        warmth: 5,
        blur: 0,
      },
      gradient: "linear-gradient(135deg, #2c3e50 0%, #34495e 100%)",
    },
    {
      id: "rocio_editorial_headshot",
      name: "Rocio Editorial",
      description: "Personal-brand with personality",
      adjustments: {
        brightness: 3,
        contrast: 18,
        saturation: -5,
        warmth: 8,
        blur: 0,
      },
      gradient: "linear-gradient(135deg, #8e44ad 0%, #3498db 100%)",
    },
    {
      id: "rocio_linkedin_ready",
      name: "Rocio LinkedIn",
      description: "Optimized for LinkedIn compression",
      adjustments: {
        brightness: 5,
        contrast: 15,
        saturation: 5,
        warmth: 3,
        blur: 0,
      },
      gradient: "linear-gradient(135deg, #0077b5 0%, #00a0dc 100%)",
    },
    {
      id: "rocio_studio_bw",
      name: "Rocio Studio B&W",
      description: "Premium black and white",
      adjustments: {
        brightness: 0,
        contrast: 20,
        saturation: -100,
        warmth: 0,
        blur: 0,
      },
      gradient: "linear-gradient(135deg, #000000 0%, #ffffff 100%)",
    },
  ],
  defaultRetouchIntensity: "strong",
  retouchDefaults: {
    skinSmoothing: 15,
    eyeEnhancement: true,
    teethWhitening: true,
    backgroundEnhancement: true,
    strayHairRemoval: true,
  },
  detectionHints: ["headshot", "portrait", "professional", "business"],
};

// --- Quinceañera ---
const QUINCEANERA: ShootMode = {
  id: "quinceanera",
  name: "Quinceañera",
  nameEs: "Quinceañera",
  emoji: "👑",
  description: "Royal, cultural, the quinceañera as protagonist",
  cullPriorities: {
    sharpness: 2,
    eyesOpen: 2,
    expression: 2,
    composition: 2,
    duplicateTolerance: "medium",
  },
  presets: [
    {
      id: "rocio_quince_royal",
      name: "Rocio Quince Royal",
      description: "Formal gown — deep saturation, gold warmth",
      adjustments: {
        brightness: 3,
        contrast: 15,
        saturation: 15,
        warmth: 15,
        blur: 0,
      },
      gradient: "linear-gradient(135deg, #d4af37 0%, #c9302c 100%)",
    },
    {
      id: "rocio_quince_princess",
      name: "Rocio Soft Princess",
      description: "Softer for portrait moments",
      adjustments: {
        brightness: 8,
        contrast: 8,
        saturation: 5,
        warmth: 18,
        blur: 1,
      },
      gradient: "linear-gradient(135deg, #ffc0cb 0%, #ffd700 100%)",
    },
    {
      id: "rocio_quince_party",
      name: "Rocio Quince Party",
      description: "Reception and dance shots",
      adjustments: {
        brightness: 5,
        contrast: 18,
        saturation: 20,
        warmth: 10,
        blur: 0,
      },
      gradient: "linear-gradient(135deg, #8e44ad 0%, #e74c3c 100%)",
    },
    {
      id: "rocio_charreria_bronze",
      name: "Rocio Charrería Bronze",
      description: "Traditional Mexican-style shoots",
      adjustments: {
        brightness: 3,
        contrast: 12,
        saturation: 10,
        warmth: 25,
        blur: 0,
      },
      gradient: "linear-gradient(135deg, #8b4513 0%, #cd7f32 100%)",
    },
  ],
  defaultRetouchIntensity: "standard",
  retouchDefaults: {
    skinSmoothing: 12,
    eyeEnhancement: true,
    teethWhitening: true,
    backgroundEnhancement: true,
    strayHairRemoval: true,
  },
  detectionHints: ["quinceanera", "quinceañera", "15", "xv", "fifteen"],
};

// --- General fallback ---
const GENERAL: ShootMode = {
  id: "general",
  name: "General",
  nameEs: "General",
  emoji: "📷",
  description: "Mixed or unspecified shoots",
  cullPriorities: {
    sharpness: 2,
    eyesOpen: 1,
    expression: 1,
    composition: 1,
    duplicateTolerance: "medium",
  },
  presets: [
    {
      id: "natural",
      name: "Natural",
      description: "Light enhancement",
      adjustments: { brightness: 5, contrast: 8, saturation: 5, warmth: 5, blur: 0 },
      gradient: "linear-gradient(135deg, #a8e6cf 0%, #ffd3b6 100%)",
    },
    {
      id: "editorial",
      name: "Editorial",
      description: "Bold contrast",
      adjustments: { brightness: -3, contrast: 20, saturation: -15, warmth: -8, blur: 0 },
      gradient: "linear-gradient(135deg, #2c3e50 0%, #fd746c 100%)",
    },
    {
      id: "film",
      name: "Film",
      description: "Vintage film tone",
      adjustments: { brightness: -5, contrast: 10, saturation: -20, warmth: 15, blur: 0 },
      gradient: "linear-gradient(135deg, #8b4513 0%, #d2b48c 100%)",
    },
  ],
  defaultRetouchIntensity: "standard",
  retouchDefaults: {
    skinSmoothing: 8,
    eyeEnhancement: true,
    teethWhitening: false,
    backgroundEnhancement: true,
    strayHairRemoval: true,
  },
  detectionHints: [],
};

export const SHOOT_MODES: ShootMode[] = [
  GENERAL,
  MATERNITY,
  NEWBORN,
  CAKE_SMASH,
  FAMILY,
  HEADSHOT,
  QUINCEANERA,
];

export function getShootMode(id: ShootModeId): ShootMode {
  return SHOOT_MODES.find((m) => m.id === id) || GENERAL;
}
