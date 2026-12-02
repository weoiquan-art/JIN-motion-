// The timeline of the version being rendered (eleven / classic), for the scenes.
import { createContext, useContext } from "react";
import type { Timeline } from "./timeline.ts";

export const TLContext = createContext<Timeline | null>(null);

export const useTL = (): Timeline => {
  const tl = useContext(TLContext);
  if (!tl) throw new Error("Postcode scenes need a TLContext.Provider");
  return tl;
};
