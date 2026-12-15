/*************************************************
 * CineCircle
 * index.ts
 * Created by Sarankumar on 14/12/2024
 * Copyright ©
 *************************************************/

export { COLOR } from "./colors";
export { FONT_SIZE, FONT_WEIGHT } from "./typography";
export { END_POINT } from "./apiURL";
export { routerURLs } from "./routerURLs";

export const KEYS = {
  localStorage: {
    accessToken: "cinecircle:accessToken",
    watchlist: "cinecircle:watchlist",
    reviews: "cinecircle:reviews",
    posts: "cinecircle:posts",
    following: "cinecircle:following",
    profile: "cinecircle:profile",
  },
} as const;
