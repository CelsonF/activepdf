import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** Mantém `v` entre 0 e `max` (coordenadas de página vão de 0 a 1). */
export function clamp01(v: number, max = 1) {
  return Math.max(0, Math.min(max, v));
}
