import { backendFetch } from "@/lib/api/client";

export type AnalyticsPeriod =
  | "Current Week"
  | "Last Week"
  | "1 Month"
  | "3 Months"
  | "6 Months"
  | "12 Months"
  | "24 Months";

export const analyticsPeriods: AnalyticsPeriod[] = [
  "Current Week",
  "Last Week",
  "1 Month",
  "3 Months",
  "6 Months",
  "12 Months",
  "24 Months",
];

export type PmcPoint = {
  date: string;
  TSS: number;
  CTL: number;
  ATL: number;
  TSB: number;
};

export type PmcResponse = {
  data: PmcPoint[];
};

export type LoadPoint = {
  group: string;
  start: string;
  end: string;
  load: number;
  duration: number;
  distance: number;
  elevation: number;
  npower: number;
  intensity: number;
  calories: number;
};

export type LoadResponse = {
  data: LoadPoint[];
};

export type EfficiencyPoint = {
  group: string;
  start: string;
  end: string;
  eff: number;
  eff_ride?: number;
  eff_vride?: number;
};

export type EfficiencyResponse = {
  data: EfficiencyPoint[];
};

export type EftpPoint = {
  group: string;
  start: string;
  end: string;
  eftp: number;
};

export type EftpResponse = {
  data: EftpPoint[];
};

export type PowerZonePoint = {
  group: string;
  start: string;
  end: string;
  Recovery: number;
  Endurance: number;
  Tempo: number;
  "Sweet Spot": number;
  Threshold: number;
  "VO2 Max": number;
  "Anaerobic Capacity": number;
};

export type PowerZoneResponse = {
  data: PowerZonePoint[];
};

async function analyticsFetch<T>(token: string, path: string, period: AnalyticsPeriod) {
  return backendFetch<T>(path, {
    method: "POST",
    token,
    body: JSON.stringify({ period }),
  });
}

export async function getPmcSummary(token: string, period: AnalyticsPeriod = "6 Months") {
  return analyticsFetch<PmcResponse>(token, "/api/v2/analytics/summary/pmc", period);
}

export async function getLoadSummary(token: string, period: AnalyticsPeriod = "6 Months") {
  return analyticsFetch<LoadResponse>(token, "/api/v2/analytics/summary/load", period);
}

export async function getEfficiencySummary(
  token: string,
  period: AnalyticsPeriod = "6 Months",
) {
  return analyticsFetch<EfficiencyResponse>(
    token,
    "/api/v2/analytics/summary/efficiency",
    period,
  );
}

export async function getEftpSummary(token: string, period: AnalyticsPeriod = "6 Months") {
  return analyticsFetch<EftpResponse>(token, "/api/v2/analytics/summary/eftp", period);
}

export async function getPowerZoneSummary(
  token: string,
  period: AnalyticsPeriod = "6 Months",
) {
  return analyticsFetch<PowerZoneResponse>(
    token,
    "/api/v2/analytics/summary/power_zone",
    period,
  );
}
