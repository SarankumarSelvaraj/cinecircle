/*************************************************
 * CineCircle
 * routerURLs.ts
 * Created by Sarankumar on 14/12/2024
 * Copyright ©
 *************************************************/

export const routerURLs = {
  auth: {
    login: "/login",
    register: "/register",
  },
  public: {
    home: "/",
    discover: "/discover",
    trending: "/trending",
    community: "/community",
    about: "/about",
  },
  user: {
    feed: "/",
    watchlist: "/watchlist",
    profile: "/profile",
    movieDetails: "/movies/:movieId",
    userProfile: "/users/:username",
    settings: {
      profile: "/settings/profile",
      account: "/settings/account",
    },
  },
} as const;
