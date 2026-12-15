/*************************************************
 * CineCircle
 * typography.ts
 * Created by Sarankumar on 14/12/2024
 * Copyright ©
 *************************************************/

export const FONT_SIZE = {
  xs: "11px",
  sm: "13px",
  md: "15px",
  base: "15px",
  lg: "17px",
  xl: "19px",
  xxl: "24px",
  xxxl: "32px",
} as const;

export const FONT_WEIGHT = {
  light: 300,
  regular: 400,
  medium: 500,
  semiBold: 600,
  bold: 700,
} as const;

export type FontSizeKey = keyof typeof FONT_SIZE;
export type FontWeightKey = keyof typeof FONT_WEIGHT;
