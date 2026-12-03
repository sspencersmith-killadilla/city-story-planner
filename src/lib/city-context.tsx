import { createContext, useContext } from "react";
import { cityConfig as defaultCity, type CityConfig } from "@/city.config";

export interface CityInfo extends CityConfig { id: string; slug: string }
export const CityContext = createContext<CityInfo | null>(null);
export function useCity(): CityInfo {
  const c = useContext(CityContext);
  if (!c) throw new Error("useCity must be used inside a city page");
  return c;
}

/** For components that also render outside a city page (e.g. shared plans). */
export function useCityOrDefault(): CityConfig {
  return useContext(CityContext) ?? defaultCity;
}
