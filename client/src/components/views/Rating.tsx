/*************************************************
 * CineCircle
 * Rating.tsx
 * Created by Sarankumar on 14/12/2024
 * Copyright ©
 *************************************************/

import { Star } from "lucide-react";
import { createStyles } from "../mui/MuiStyle";
import { COLOR, FONT_SIZE, FONT_WEIGHT } from "../../configs";

type RatingProps = {
  value: number;
  small?: boolean;
};

export function Rating({ value, small = false }: RatingProps) {
  return (
    <span style={small ? styles.ratingSmall : styles.rating}>
      <Star
        size={small ? 13 : 15}
        fill="currentColor"
        strokeWidth={1.5}
      />
      {value.toFixed(1)}
    </span>
  );
}

const styles = createStyles({
  rating: {
    display: "inline-flex",
    alignItems: "center",
    gap: 4,
    color: COLOR.warning100,
    fontSize: FONT_SIZE.md,
    fontWeight: FONT_WEIGHT.medium,
  },
  ratingSmall: {
    display: "inline-flex",
    alignItems: "center",
    gap: 3,
    color: COLOR.warning100,
    fontSize: FONT_SIZE.sm,
    fontWeight: FONT_WEIGHT.medium,
  },
});
