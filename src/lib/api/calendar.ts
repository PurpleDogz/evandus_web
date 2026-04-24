import { addDays, endOfWeek, format, startOfWeek } from "date-fns";

import { backendFetch } from "@/lib/api/client";

export const calendarItemCategories = [
  "Ride",
  "Run",
  "Swim",
  "Weights",
  "Walk",
  "Workout",
  "Yoga",
  "Race",
  "Rowing",
  "Rest",
  "Out Sick",
] as const;

export type CalendarItemCategory = (typeof calendarItemCategories)[number];

export const calendarWorkoutTypes = [
  "Ride",
  "Run",
  "Swim",
  "Rowing",
  "Weights",
] as const;

export type CalendarWorkoutType = (typeof calendarWorkoutTypes)[number];

export type CalendarItemMeta = {
  duration?: number | null;
  load?: number | null;
  repeat_weekly?: boolean | null;
  completed?: boolean | null;
  workout_type?: CalendarWorkoutType | null;
  type?: string | null;
  workout?: Record<string, unknown> | null;
  at_duration?: number | null;
  family?: string | null;
  diff?: "Base" | "Achievable" | "Challenge" | null;
  [key: string]: unknown;
};

export type CalendarTimelineEvent = {
  id: string;
  kind: "activity" | "calendar_item";
  start_time: string;
  end_time: string;
  title: string;
  category: string;
  status: string;
  resource?: {
    type: string;
    id: number;
    links?: {
      self?: string;
    };
  };
  attributes?: {
    id?: number;
    time?: string;
    name?: string;
    type?: string;
    load?: number;
    intensity?: number;
    moving_time?: number;
    distance?: number;
    title?: string;
    category?: string;
    start_time?: string;
    end_time?: string;
    notes?: string | null;
    meta?: CalendarItemMeta | null;
    linked_activity_id?: number | null;
    created_time?: string | null;
    [key: string]: unknown;
  };
};

export type CalendarTimelineResponse = {
  data: CalendarTimelineEvent[];
  included: {
    review?: {
      indicator?: number;
      title: string;
      desc: string;
      daily_load: string;
      days_elapsed: number;
      range_desc?: string;
      weekly_summary?: Array<{
        load?: number;
        duration?: number;
        distance?: number;
        elevation?: number;
        power?: number;
        intensity?: number;
        calories?: number;
        pace?: number;
      }>;
      cycle: {
        theme: string;
        plan: string;
        hours: string;
        position: number;
        length: number;
        interval?: string;
      };
    };
    plans?: Array<{ week_start: string; summary: string | { theme?: string; plan?: string; position?: number; length?: number; hours?: number | string; interval?: string } | null }>;
  };
  meta: {
    version: number;
    request: {
      start_date: string;
      end_date: string;
      kinds?: string[];
      categories?: string[];
      activity_type?: string | null;
      include?: string[];
      activity_fields?: string[];
      item_fields?: string[];
      limit?: number | null;
      review_data_type?: string | null;
      review_activity_type?: string | null;
    };
    count: number;
    capabilities: {
      item_fields: string[];
      item_include: string[];
      timeline_include: string[];
      timeline_kinds: Array<CalendarTimelineEvent["kind"]>;
      categories: string[];
      workout_types: string[];
      autotrain_diff: string[];
    };
  };
};

export type CalendarTimelineOptions = {
  startDate?: string;
  endDate?: string;
  include?: string;
  kinds?: string;
  categories?: string;
  activityType?: string;
  limit?: number;
};

export async function getCalendarTimeline(token: string, options: CalendarTimelineOptions = {}) {
  const now = new Date();
  const start = addDays(startOfWeek(now, { weekStartsOn: 1 }), -4);
  const end = addDays(endOfWeek(now, { weekStartsOn: 1 }), 10);

  return backendFetch<CalendarTimelineResponse>("/api/v2/calendar/timeline", {
    token,
    query: {
      start_date: options.startDate ?? format(start, "yyyy-MM-dd"),
      end_date: options.endDate ?? format(end, "yyyy-MM-dd"),
      kinds: options.kinds,
      categories: options.categories,
      activity_type: options.activityType,
      include: options.include ?? "plans,review",
      activity_fields: "id,time,name,type,load,moving_time,distance",
      item_fields: "id,title,category,start_time,end_time,notes,meta,linked_activity_id,created_time",
      limit: options.limit,
    },
  });
}
