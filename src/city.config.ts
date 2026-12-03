/**
 * CommonWire city configuration shape and the default (sample) city.
 * On the hosted platform each registered city stores its own config in the `cities` table;
 * a single-city self-host can edit `cityConfig` below.
 */
export type DepartmentId =
  | "parks"
  | "public-works"
  | "council"
  | "public-safety"
  | "economic-dev"
  | "communications";

export interface CityConfig {
  cityName: string;
  shortName: string;
  sealUrl: string;
  colors: { primary: string; secondary: string; emergencyAccent: string };
  contact: { phone: string; email: string; address: string; website: string };
  timezone: string;
  population: number;
  activeDepartments: { id: DepartmentId; name: string }[];
  neighborhoods: string[];
  languages: { code: string; label: string }[];
}

export const cityConfig: CityConfig = {
  cityName: "City of Oakridge",
  shortName: "Oakridge",
  sealUrl: "/oakridge-seal.svg",
  colors: { primary: "#1d3f72", secondary: "#0f766e", emergencyAccent: "#b42318" },
  contact: {
    phone: "(555) 010-2000",
    email: "communications@oakridge.example.gov",
    address: "100 Civic Center Plaza, Oakridge, ST 00000",
    website: "https://oakridge.example.gov",
  },
  timezone: "America/Chicago",
  population: 64200,
  activeDepartments: [
    { id: "parks", name: "Parks & Rec" },
    { id: "public-works", name: "Public Works" },
    { id: "council", name: "City Council" },
    { id: "public-safety", name: "Police/Fire" },
    { id: "economic-dev", name: "Economic Development" },
    { id: "communications", name: "Communications" },
  ],
  neighborhoods: ["Downtown", "Northgate", "Riverside", "Westfield", "Eastwood Hills"],
  languages: [
    { code: "en", label: "English" },
    { code: "es", label: "Español" },
  ],
};

export const allDepartments: { id: DepartmentId; name: string }[] = cityConfig.activeDepartments;

export function deptName(city: Pick<CityConfig, "activeDepartments">, id: DepartmentId): string {
  return city.activeDepartments.find((d) => d.id === id)?.name ?? allDepartments.find((d) => d.id === id)?.name ?? id;
}
