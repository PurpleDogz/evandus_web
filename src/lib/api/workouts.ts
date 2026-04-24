import { backendFetch } from "@/lib/api/client";
import { BACKEND_BASE_URL } from "@/lib/env";

export type WorkoutCard = {
  id: number;
  name: string;
  family: string;
  duration: string;
  load: number;
  intensity: number;
  difficulty: number;
  dominant_zone: string;
};

export type WorkoutQueryResponse = {
  data: Array<{
    data: WorkoutCard;
    links: {
      self: string;
      download: string;
      download_per_second: string;
    };
  }>;
};

export type WorkoutSummaryResponse = {
  data: {
    zones: Array<{
      zone: string;
      workout_count: number;
      average_difficulty: number;
    }>;
    activities: Array<{
      activity_id: number;
      time: string;
      workout_name: string;
      zone: string;
      status: string;
      difficulty: number;
      planned_load: number;
      actual_load: number;
      elapsed_time: number;
    }>;
  };
};

export type AutotrainResponse = {
  data: Array<{
    slot: string;
    resource: {
      data: WorkoutCard;
      included?: {
        profile?: {
          data: Array<{ time_seconds: number; power_pct: number }>;
        };
      };
    };
  }>;
};

export type WorkoutDetailResponse = {
  data: WorkoutCard & {
    description: string;
    family_group: string;
  };
  included: {
    history?: { times_completed: number };
    profile?: {
      data: Array<{ time_seconds: number; power_pct: number }>;
      point_count: number;
    };
  };
  links: {
    download: string;
    download_per_second: string;
  };
};

export async function getWorkouts(token: string) {
  return backendFetch<WorkoutQueryResponse>("/api/v2/workouts/query", {
    method: "POST",
    token,
    body: JSON.stringify({
      limit: 9,
      fields: [
        "id",
        "name",
        "family",
        "duration",
        "load",
        "intensity",
        "difficulty",
        "dominant_zone",
      ],
    }),
  });
}

export async function getWorkoutSummary(token: string) {
  return backendFetch<WorkoutSummaryResponse>("/api/v2/workouts/summary", {
    token,
  });
}

export async function getAutotrain(token: string) {
  return backendFetch<AutotrainResponse>("/api/v2/workouts/autotrain", {
    method: "POST",
    token,
    body: JSON.stringify({
      fields: [
        "id",
        "name",
        "family",
        "duration",
        "load",
        "intensity",
        "difficulty",
        "dominant_zone",
      ],
      include: ["profile"],
      profile_format: "records",
    }),
  });
}

export async function getWorkout(token: string, id: number) {
  return backendFetch<WorkoutDetailResponse>(`/api/v2/workouts/${id}`, {
    token,
    query: {
      include: "profile,history",
      profile_format: "records",
    },
  });
}

export async function getWorkoutZwo(token: string, id: number) {
  const response = await fetch(`${BACKEND_BASE_URL}/api/v2/workouts/${id}/download`, {
    headers: {
      Cookie: `access_EVANDER=${token}`,
    },
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error(`Failed to load workout ZWO: ${response.status} ${response.statusText}`);
  }

  return response.text();
}
