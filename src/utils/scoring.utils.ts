import { University } from "src/types/university.interface";

export function clamp01(x: number) {
  return Math.max(0, Math.min(1, x));
}

export function map0to100To1to6(score: number) {
  if (score <= 20) return 1;
  if (score <= 35) return 2;
  if (score <= 50) return 3;
  if (score <= 65) return 4;
  if (score <= 80) return 5;
  return 6;
}

export function avg(arr: number[]) {
  if (!arr || arr.length === 0) return 0;
  return arr.reduce((a, b) => a + b, 0) / arr.length;
}

export function parseSatMid(s: University) {
  if (typeof s.satMidLower === 'number' && typeof s.satMidUpper === 'number') {
    return (s.satMidLower + s.satMidUpper) / 2;
  }
  return null;
}