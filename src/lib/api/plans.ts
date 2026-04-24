import { backendFetch } from "@/lib/api/client";

export type PlanResponse = {
  period: string;
  name: string;
  target_seconds: number;
  remaining_seconds: number;
  over_seconds: number;
  cycle: {
    theme: string;
    plan: string;
    hours: string;
    position: number;
    length: number;
  };
  data: Array<Record<string, number | string>>;
};

export async function getPlan(token: string) {
  return backendFetch<PlanResponse>("/api/plan", {
    method: "POST",
    token,
    body: JSON.stringify({ period: "Current Week" }),
  });
}
