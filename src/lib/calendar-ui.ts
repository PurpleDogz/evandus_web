import {
  addDays,
  addWeeks,
  eachDayOfInterval,
  endOfWeek,
  format,
  getISOWeek,
  parseISO,
} from "date-fns";

import {
  type CalendarItemMeta,
  type CalendarTimelineEvent,
  type CalendarTimelineResponse,
} from "@/lib/api/calendar";

export const sportFilters = [
  { value: "All", label: "All" },
  { value: "Ride", label: "Ride" },
  { value: "Run", label: "Run" },
  { value: "Swim", label: "Swim" },
  { value: "Rowing", label: "Row" },
  { value: "Weights", label: "Weights" },
] as const;

export const scopeFilters = [
  { value: "all", label: "Everything" },
  { value: "completed", label: "Completed" },
  { value: "planned", label: "Planned" },
] as const;

export type CalendarScope = (typeof scopeFilters)[number]["value"];

export type CalendarWeekRow = {
  start: Date;
  isoWeek: number;
  isFocusWeek: boolean;
  planSummary: string | null;
  totals: {
    load: number;
    duration: number;
    distance: number;
    completed: number;
    planned: number;
  };
  days: Array<{
    date: Date;
    items: CalendarTimelineEvent[];
  }>;
};

export function asDate(input: string) {
  return parseISO(input);
}

export function formatDateKey(input: Date | string) {
  return format(typeof input === "string" ? asDate(input) : input, "yyyy-MM-dd");
}

export function formatDateTimeInput(input: string) {
  return format(asDate(input), "yyyy-MM-dd'T'HH:mm");
}

export function coerceScope(
  value: string | null | undefined,
  fallback: CalendarScope,
): CalendarScope {
  return scopeFilters.some((option) => option.value === value) ? (value as CalendarScope) : fallback;
}

export function coerceType(value: string | null | undefined, fallback: string) {
  return sportFilters.some((option) => option.value === value) ? value ?? fallback : fallback;
}

export function getCalendarItemId(event: CalendarTimelineEvent) {
  if (event.kind !== "calendar_item") return null;
  if (event.resource?.id) return event.resource.id;

  const match = event.id.match(/(\d+)$/);
  return match ? Number(match[1]) : null;
}

export function getEventNotes(event: CalendarTimelineEvent | null) {
  return typeof event?.attributes?.notes === "string" ? event.attributes.notes : null;
}

export function getEventMeta(event: CalendarTimelineEvent | null) {
  return (event?.attributes?.meta ?? null) as CalendarItemMeta | null;
}

export function getEventDuration(event: CalendarTimelineEvent | null) {
  if (!event) return null;

  if (event.kind === "calendar_item") {
    return getEventMeta(event)?.duration ?? null;
  }

  return event.attributes?.moving_time ?? null;
}

export function getEventLoad(event: CalendarTimelineEvent | null) {
  if (!event) return null;

  if (event.kind === "calendar_item") {
    return getEventMeta(event)?.load ?? event.attributes?.load ?? null;
  }

  return event.attributes?.load ?? null;
}

export function getEventDistance(event: CalendarTimelineEvent | null) {
  return event?.attributes?.distance ?? null;
}

export function getDisplayType(event: CalendarTimelineEvent) {
  const meta = getEventMeta(event);
  const raw =
    event.kind === "calendar_item"
      ? meta?.workout_type ?? event.category
      : event.attributes?.type ?? event.category;

  if (raw === "VirtualRide") return "Ride";
  return raw ?? event.category;
}

export function getEventPalette(event: CalendarTimelineEvent) {
  const key = getDisplayType(event);

  switch (key) {
    case "Run":
      return {
        border: "border-lime-400/35",
        badge: "bg-lime-400/16 text-lime-100",
        surface: "linear-gradient(180deg, rgba(132,204,22,0.16) 0%, rgba(6,17,31,0.95) 100%)",
      };
    case "Swim":
      return {
        border: "border-blue-400/35",
        badge: "bg-blue-400/16 text-blue-100",
        surface: "linear-gradient(180deg, rgba(96,165,250,0.16) 0%, rgba(6,17,31,0.95) 100%)",
      };
    case "Weights":
      return {
        border: "border-amber-400/35",
        badge: "bg-amber-400/16 text-amber-100",
        surface: "linear-gradient(180deg, rgba(251,191,36,0.16) 0%, rgba(6,17,31,0.95) 100%)",
      };
    case "Rowing":
      return {
        border: "border-indigo-400/35",
        badge: "bg-indigo-400/16 text-indigo-100",
        surface: "linear-gradient(180deg, rgba(129,140,248,0.16) 0%, rgba(6,17,31,0.95) 100%)",
      };
    case "Workout":
      return {
        border: "border-fuchsia-400/35",
        badge: "bg-fuchsia-400/16 text-fuchsia-100",
        surface: "linear-gradient(180deg, rgba(232,121,249,0.16) 0%, rgba(6,17,31,0.95) 100%)",
      };
    case "Race":
      return {
        border: "border-rose-400/35",
        badge: "bg-rose-400/16 text-rose-100",
        surface: "linear-gradient(180deg, rgba(251,113,133,0.16) 0%, rgba(6,17,31,0.95) 100%)",
      };
    default:
      return {
        border: "border-cyan-400/35",
        badge: "bg-cyan-400/16 text-cyan-100",
        surface: "linear-gradient(180deg, rgba(56,189,248,0.18) 0%, rgba(6,17,31,0.95) 100%)",
      };
  }
}

export function matchesTypeFilter(event: CalendarTimelineEvent, selectedType: string) {
  if (selectedType === "All") return true;
  return getDisplayType(event) === selectedType;
}

export function matchesScopeFilter(event: CalendarTimelineEvent, selectedScope: CalendarScope) {
  if (selectedScope === "all") return true;
  if (selectedScope === "planned") return event.kind === "calendar_item";
  return event.kind === "activity";
}

function coercePlanSummary(
  summary: string | { theme?: string; plan?: string; position?: number; length?: number; hours?: number | string; interval?: string } | null | undefined,
): string | null {
  if (!summary) return null;
  if (typeof summary === "string") return summary;
  const parts: string[] = [];
  if (summary.plan) parts.push(summary.plan);
  if (summary.theme) parts.push(summary.theme);
  if (summary.position != null && summary.length != null) parts.push(`Wk ${summary.position}/${summary.length}`);
  if (summary.hours) parts.push(`${summary.hours}h`);
  return parts.join(" · ") || null;
}

export function buildWeekRows(
  events: CalendarTimelineEvent[],
  focusWeekStart: string,
  plans: CalendarTimelineResponse["included"]["plans"],
) {
  const baseWeekStart = asDate(focusWeekStart);

  return [-1, 0, 1].map<CalendarWeekRow>((offset) => {
    const weekStart = addWeeks(baseWeekStart, offset);
    const weekEnd = endOfWeek(weekStart, { weekStartsOn: 1 });
    const days = eachDayOfInterval({ start: weekStart, end: weekEnd }).map((date) => {
      const dateKey = formatDateKey(date);
      const dayItems = events
        .filter((event) => formatDateKey(event.start_time) === dateKey)
        .sort((left, right) => left.start_time.localeCompare(right.start_time));

      return { date, items: dayItems };
    });

    const totals = days.reduce(
      (acc, day) => {
        day.items.forEach((item) => {
          acc.load += getEventLoad(item) ?? 0;
          acc.duration += getEventDuration(item) ?? 0;
          acc.distance += getEventDistance(item) ?? 0;
          if (item.kind === "activity") acc.completed += 1;
          if (item.kind === "calendar_item") acc.planned += 1;
        });

        return acc;
      },
      { load: 0, duration: 0, distance: 0, completed: 0, planned: 0 },
    );

    return {
      start: weekStart,
      isoWeek: getISOWeek(weekStart),
      isFocusWeek: offset === 0,
      planSummary: coercePlanSummary(
        plans?.find((plan) => plan.week_start === formatDateKey(weekStart))?.summary,
      ),
      totals,
      days,
    };
  });
}

export async function readErrorMessage(response: Response) {
  const payload = (await response.json().catch(() => null)) as { message?: string } | null;
  return payload?.message ?? `Request failed with ${response.status}`;
}

export function buildQueryString(
  searchParams: URLSearchParams,
  updates: Record<string, string | null | undefined>,
) {
  const next = new URLSearchParams(searchParams.toString());

  Object.entries(updates).forEach(([key, value]) => {
    if (!value || value === "All" || value === "all") {
      next.delete(key);
      return;
    }

    next.set(key, value);
  });

  return next.toString();
}

export function getWeekRangeLabel(weekStart: Date) {
  return `${format(weekStart, "d MMM")} - ${format(addDays(weekStart, 6), "d MMM")}`;
}
