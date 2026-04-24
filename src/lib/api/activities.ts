import { backendFetch } from "@/lib/api/client";

export type ActivityCard = {
  id: number;
  name: string;
  time: string;
  type: string;
  distance: number;
  moving_time: number;
  load: number;
  intensity: number;
};

type ActivityResource = {
  data: ActivityCard;
};

export type ActivitiesQueryResponse = {
  data: ActivityResource[];
  meta: {
    has_more?: boolean;
    count: number;
  };
};

export type ActivityDetailResponse = {
  data: {
    id: number;
    name: string;
    description: string | null;
    type: string;
    time: string;
    distance: number;
    elapsed_time: number;
    moving_time: number;
    intensity: number;
    load: number;
    calories: number;
    power_average: number;
    power_normalized: number;
    power_max: number;
    elevation_gain: number;
    speed_average: number;
    speed_max: number;
    major_power_zone: string;
    difficulty: number;
    ftp: number;
    eftp: number;
    linked_workout: number | null;
    linked_workout_status: string | null;
    average_cadence: number | null;
    external_reference: string | null;
  };
  included: {
    peaks?: {
      power_curve?: Array<{
        time: string;
        time_seconds: number;
        power: number;
      }>;
    };
    zones?: {
      power?: Array<[string, number]>;
      cadence?: Array<[string, number]>;
    };
    streams?: {
      data?: Array<{
        time: string;
        power?: number;
        heartrate?: number;
        cadence?: number;
        speed?: number;
        distance?: number;
        altitude?: number;
        elevation?: number;
      }>;
    };
  };
};

export async function getActivities(token: string, limit = 12) {
  return backendFetch<ActivitiesQueryResponse>("/api/v2/activities/query", {
    method: "POST",
    token,
    body: JSON.stringify({
      limit,
      fields: [
        "id",
        "name",
        "time",
        "type",
        "distance",
        "moving_time",
        "load",
        "intensity",
      ],
    }),
  });
}

export async function getActivityDetail(token: string, id: number) {
  const activityPath = `/api/v2/activities/${id}`;

  return backendFetch<ActivityDetailResponse>(activityPath, {
    token,
    query: {
      include: "peaks,zones,streams",
      stream_fields: "time,power,heartrate,cadence,speed,distance,altitude,elevation",
      stream_format: "records",
    },
  });
}
