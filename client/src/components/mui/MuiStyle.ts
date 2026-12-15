/*************************************************
 * CineCircle
 * MuiStyle.ts
 * Created by Sarankumar on 14/12/2024
 * Copyright ©
 *************************************************/

import { CSSProperties } from "react";
import { SxProps, Theme } from "@mui/material";

type StyleValue = CSSProperties | SxProps<Theme>;
type StylesObject = Record<string, StyleValue>;

/**
 * Helper function to create typed styles for components
 * Supports both regular CSS properties and MUI sx props
 */
export function createStyles<T extends StylesObject>(styles: T): T {
  return styles;
}
