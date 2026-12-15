/*************************************************
 * CineCircle
 * ButtonField.tsx
 * Created by Sarankumar on 14/12/2024
 * Copyright ©
 *************************************************/

import { Button, ButtonProps, CircularProgress } from "@mui/material";
import { createStyles } from "../mui/MuiStyle";
import { COLOR } from "../../configs";

type ButtonFieldProps = ButtonProps & {
  loading?: boolean;
  loadingText?: string;
};

export function ButtonField({
  loading = false,
  loadingText,
  disabled,
  children,
  ...props
}: ButtonFieldProps) {
  return (
    <Button
      {...props}
      disabled={disabled || loading}
      startIcon={loading ? <CircularProgress size={16} sx={{ color: COLOR.white }} /> : props.startIcon}
      sx={{
        ...styles.button,
        ...props.sx,
      }}
    >
      {loading && loadingText ? loadingText : children}
    </Button>
  );
}

const styles = createStyles({
  button: {
    textTransform: "none",
    fontWeight: 500,
  },
});
