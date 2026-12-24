import type { MobileText } from "@/shared/lib/text";

export function dailyTimeText(value: string, { format }: Pick<MobileText, "format">): string {
  const date = new Date(value);
  const clock = { hour: "2-digit", minute: "2-digit" } as const;
  return date.toDateString() === new Date().toDateString()
    ? format.date(date, clock)
    : format.date(date, { month: "short", day: "numeric", ...clock });
}
