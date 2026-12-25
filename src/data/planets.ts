import { Planet } from "../types/planet";

export const planets: Planet[] = [
  {
    id: 1,
    name: "Moon",
    duration: 1,
    description: "A short reset for one small learning goal.",
    apiId: "lune",
  },
  {
    id: 2,
    name: "Mars",
    duration: 25,
    description: "Standard focus session for studying.",
    apiId: "mars",
  },
  {
    id: 3,
    name: "Jupiter",
    duration: 45,
    description: "Long focus session for deep learning.",
    apiId: "jupiter",
  },
];

export function findPlanetById(id: number): Planet | undefined {
  for (const planet of planets) {
    if (planet.id === id) return planet;
  }
  return undefined;
}

export function findPlanetByName(name: string): Planet | undefined {
  for (const planet of planets) {
    if (planet.name === name) return planet;
  }
  return undefined;
}
