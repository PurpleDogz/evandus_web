import { clsx, type ClassValue } from "clsx";
import { format, formatDistanceToNowStrict, parseISO } from "date-fns";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatNumber(value: number | null | undefined) {
  if (value == null || Number.isNaN(value)) return "--";
  return new Intl.NumberFormat("en-US").format(Math.round(value));
}

export function formatMetric(value: number | null | undefined, suffix = "") {
  if (value == null || Number.isNaN(value)) return "--";
  return `${formatNumber(value)}${suffix}`;
}

export function formatDuration(seconds: number | null | undefined) {
  if (seconds == null || Number.isNaN(seconds)) return "--";
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  if (hours > 0) return `${hours}h ${minutes}m`;
  return `${minutes}m`;
}

export function formatDistance(metres: number | null | undefined) {
  if (metres == null || Number.isNaN(metres)) return "--";
  return `${(metres / 1000).toFixed(1)} km`;
}

export function formatShortDate(input: string) {
  return format(parseISO(input), "EEE d MMM");
}

export function formatDateTime(input: string) {
  return format(parseISO(input), "EEE d MMM, h:mm a");
}

export function formatRelativeTime(input: string) {
  return formatDistanceToNowStrict(parseISO(input), { addSuffix: true });
}

export function getStatusTone(status: string | null | undefined) {
  const value = status?.toLowerCase() ?? "";
  if (value.includes("tired") || value.includes("fail")) return "text-amber-300";
  if (value.includes("fresh") || value.includes("pass")) return "text-emerald-300";
  return "text-sky-300";
}

export function chunkByDay<T extends { start_time?: string; time?: string }>(items: T[]) {
  return items.reduce<Record<string, T[]>>((acc, item) => {
    const key = (item.start_time ?? item.time ?? "").slice(0, 10);
    if (!acc[key]) acc[key] = [];
    acc[key].push(item);
    return acc;
  }, {});
}
