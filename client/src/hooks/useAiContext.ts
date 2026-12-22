/*************************************************
 * CineCircle
 * useAiContext.ts
 * Created by Sarankumar on 10/01/2025
 * Copyright ©
 *************************************************/

import { createContext, useContext } from "react";
import { IMovie } from "../entities";

export type AiMovieContext = Pick<IMovie, "title" | "year" | "genres" | "director" | "overview">;

export interface IAiContext {
  movieContext: AiMovieContext | null;
  setMovieContext: (ctx: AiMovieContext | null) => void;
}

export const AiContext = createContext<IAiContext>({
  movieContext: null,
  setMovieContext: () => {},
});

export function useAiContext() {
  return useContext(AiContext);
}
