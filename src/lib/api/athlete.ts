import { backendFetch } from "@/lib/api/client";

export type AthleteSummary = {
  display_name: string;
  ftp: number;
  fitness: number;
  fatigue: number;
  fitness_balance: string;
  three_day_load: number;
  seven_day_load: number;
  training_status: string;
  training_status_color: string;
  training_plan: string;
  pmc_change_1m: number;
  pmc_change_3m: number;
  weight: number;
  wpkg: number;
  lthr: number;
  hrm: number;
  running_threshold: string;
};

export type UserProfileResponse = {
  athlete: {
    name: string;
    username: string;
    timezone: string;
    unit_distance: string;
    unit_weight: string;
    unit_temperature: string;
    ftp: number;
    lthr: number;
    hrm: number;
    running_threshold: string;
    weight: number;
    description: string | null;
  };
  plan: {
    plan_name: string;
    weekly_seconds: number;
  };
  integrations: string[];
  available_plans: string[];
};

export async function getAthleteSummary(token: string) {
  return backendFetch<AthleteSummary>("/api/athlete", {
    method: "POST",
    body: JSON.stringify({}),
    token,
  });
}

export async function getUserProfile(token: string) {
  return backendFetch<UserProfileResponse>("/api/get_user_profile", {
    method: "POST",
    body: JSON.stringify({}),
    token,
  });
}
