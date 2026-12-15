/*************************************************
 * CineCircle
 * theme.ts
 * Created by Sarankumar on 14/12/2024
 * Copyright ©
 *************************************************/

import { createTheme } from "@mui/material/styles";
import { COLOR, FONT_SIZE, FONT_WEIGHT } from "../../configs";

export const theme = createTheme({
  palette: {
    mode: "dark",
    primary: {
      main: COLOR.primary1,
      dark: COLOR.primary2,
    },
    secondary: {
      main: COLOR.secondary1,
    },
    background: {
      default: COLOR.bg,
      paper: COLOR.surface,
    },
    text: {
      primary: COLOR.text,
      secondary: COLOR.textMuted,
    },
    error: {
      main: COLOR.error100,
    },
    success: {
      main: COLOR.success100,
    },
    warning: {
      main: COLOR.warning100,
    },
  },
  typography: {
    fontFamily: "'Inter', 'Satoshi', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
    fontSize: parseInt(FONT_SIZE.base, 10),
    h1: {
      fontSize: parseInt(FONT_SIZE.xxxl, 10),
      fontWeight: FONT_WEIGHT.bold,
    },
    h2: {
      fontSize: parseInt(FONT_SIZE.xxl, 10),
      fontWeight: FONT_WEIGHT.bold,
    },
    h3: {
      fontSize: parseInt(FONT_SIZE.xl, 10),
      fontWeight: FONT_WEIGHT.semiBold,
    },
    h4: {
      fontSize: parseInt(FONT_SIZE.lg, 10),
      fontWeight: FONT_WEIGHT.semiBold,
    },
    body1: {
      fontSize: parseInt(FONT_SIZE.base, 10),
      fontWeight: FONT_WEIGHT.regular,
    },
    body2: {
      fontSize: parseInt(FONT_SIZE.sm, 10),
      fontWeight: FONT_WEIGHT.regular,
    },
    button: {
      fontSize: parseInt(FONT_SIZE.md, 10),
      fontWeight: FONT_WEIGHT.medium,
      textTransform: "none",
    },
  },
  shape: {
    borderRadius: 16,
  },
  components: {
    MuiButton: {
      styleOverrides: {
        root: {
          borderRadius: 12,
          padding: "10px 24px",
          boxShadow: "none",
          "&:hover": {
            boxShadow: "none",
          },
        },
        contained: {
          background: COLOR.primaryGradient,
          "&:hover": {
            background: COLOR.primaryGradient,
            opacity: 0.9,
          },
        },
      },
    },
    MuiCard: {
      styleOverrides: {
        root: {
          backgroundColor: COLOR.surface,
          borderRadius: 16,
          border: `1px solid ${COLOR.border}`,
        },
      },
    },
    MuiTextField: {
      styleOverrides: {
        root: {
          "& .MuiOutlinedInput-root": {
            borderRadius: 12,
            backgroundColor: COLOR.surfaceRaised,
            "& fieldset": {
              borderColor: COLOR.border,
            },
            "&:hover fieldset": {
              borderColor: COLOR.grey600,
            },
            "&.Mui-focused fieldset": {
              borderColor: COLOR.primary1,
            },
          },
        },
      },
    },
  },
});
