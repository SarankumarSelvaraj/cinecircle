/*************************************************
 * CineCircle
 * Avatar.tsx
 * Created by Sarankumar on 14/12/2024
 * Copyright ©
 *************************************************/

import { createStyles } from "../mui/MuiStyle";
import { COLOR, FONT_SIZE, FONT_WEIGHT } from "../../configs";

type AvatarProps = {
  initials: string;
  hue?: number;
  size?: "small" | "medium" | "large";
  style?: React.CSSProperties;
};

const hueColors = [
  COLOR.primary1,
  COLOR.secondary1,
  COLOR.secondary2,
  COLOR.secondary3,
  COLOR.accent1,
  COLOR.accent2,
];

export function Avatar({ initials, hue = 0, size = "medium", style }: AvatarProps) {
  const sizeStyles = {
    small: {
      width: 24,
      height: 24,
      fontSize: FONT_SIZE.xs,
    },
    medium: {
      width: 32,
      height: 32,
      fontSize: FONT_SIZE.sm,
    },
    large: {
      width: 48,
      height: 48,
      fontSize: FONT_SIZE.md,
    },
  };

  return (
    <span
      style={{
        ...styles.avatar,
        ...sizeStyles[size],
        backgroundColor: hueColors[hue % hueColors.length],
        ...style,
      }}
      aria-hidden="true"
    >
      {initials}
    </span>
  );
}

const styles = createStyles({
  avatar: {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    borderRadius: "50%",
    color: COLOR.white,
    fontWeight: FONT_WEIGHT.semiBold,
    textTransform: "uppercase",
    flexShrink: 0,
  },
});
