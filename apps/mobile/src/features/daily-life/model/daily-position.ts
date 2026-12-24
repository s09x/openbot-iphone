import { DAILY_LIMITS } from "@openbot/contracts/daily-life";

export interface DailyPosition {
  latitude: number;
  longitude: number;
}

const POSITION = /^\s*(-?\d{1,3}(?:\.\d+)?)\s*[,;\s]\s*(-?\d{1,3}(?:\.\d+)?)\s*$/u;
const DIGITS = 6;

export const DAILY_RADIUS = { least: 30, most: 50_000, usual: 100 } as const;
export const DAILY_PLACE_NAME_LIMIT = DAILY_LIMITS.name;

export function dailyPositionText({ latitude, longitude }: DailyPosition): string {
  return `${Number(latitude.toFixed(DIGITS))}, ${Number(longitude.toFixed(DIGITS))}`;
}

export function dailyPosition(text: string): DailyPosition | null {
  const match = POSITION.exec(text);
  if (!match) return null;
  const [latitude, longitude] = [Number(match[1]), Number(match[2])];
  return Math.abs(latitude) <= 90 && Math.abs(longitude) <= 180 ? { latitude, longitude } : null;
}

export function dailyRadius(text: string): number | null {
  if (!/^\s*\d{1,6}\s*$/u.test(text)) return null;
  const radius = Number(text);
  return radius >= DAILY_RADIUS.least && radius <= DAILY_RADIUS.most ? radius : null;
}
