/*************************************************
 * CineCircle
 * colors.ts
 * Created by Sarankumar on 14/12/2024
 * Copyright ©
 *************************************************/

export const COLOR = {
  // Base colors
  white: "#FFFFFF",
  black: "#000000",

  // Primary colors
  primary1: "#a78bfa",
  primary2: "#8b5cf6",
  primaryGradient: "linear-gradient(135deg, #a78bfa 0%, #8b5cf6 100%)",

  // Accent colors
  accent1: "#d18b65",
  accent2: "#425b62",

  // Grey scale
  grey50: "#fafafa",
  grey100: "#f5f5f7",
  grey200: "#e5e5ea",
  grey300: "#d1d1d6",
  grey400: "#c7c7cc",
  grey500: "#aeaeb2",
  grey600: "#8e8e93",
  grey700: "#636366",
  grey800: "#48484a",
  grey900: "#3a3a3c",

  // Background colors
  bg: "#101014",
  surface: "#191920",
  surfaceRaised: "#22222b",
  border: "#30303a",

  // Text colors
  text: "#f5f5f7",
  textMuted: "#a3a3ad",

  // Status colors
  error100: "#f87171",
  error200: "#ef4444",
  success100: "#4ade80",
  success200: "#22c55e",
  warning100: "#fbbf24",
  warning200: "#f59e0b",

  // Secondary colors
  secondary1: "#729576",
  secondary2: "#d4a25b",
  secondary3: "#5986a6",
  secondary4: "#bd8f7a",
  secondary5: "#ce994e",
  secondary6: "#684e45",
  secondary7: "#ad8560",
  secondary8: "#51616a",

  // Semantic colors
  online: "#4ade80",
  offline: "#8e8e93",

  // Movie poster gradients
  posterGradient1: "linear-gradient(135deg, #d18b65 0%, #425b62 100%)",
  posterGradient2: "linear-gradient(135deg, #729576 0%, #d4a25b 100%)",
  posterGradient3: "linear-gradient(135deg, #5986a6 0%, #bd8f7a 100%)",
  posterGradient4: "linear-gradient(135deg, #ce994e 0%, #684e45 100%)",
  posterGradient5: "linear-gradient(135deg, #ad8560 0%, #51616a 100%)",
} as const;

export type ColorKey = keyof typeof COLOR;
