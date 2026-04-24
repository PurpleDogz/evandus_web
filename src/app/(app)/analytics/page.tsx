import Link from "next/link";

import { StackedBars } from "@/components/charts";
import { PmcChart } from "@/components/pmc-chart";
import { TrendChart } from "@/components/trend-chart";
import { Badge, Card, MetricCard, PageShell, SectionTitle } from "@/components/ui";
import {
  analyticsPeriods,
  type AnalyticsPeriod,
  getEfficiencySummary,
  getEftpSummary,
  getLoadSummary,
  getPmcSummary,
  getPowerZoneSummary,
} from "@/lib/api/analytics";
import { requireSession } from "@/lib/auth";
import { cn, formatDistance, formatDuration, formatMetric } from "@/lib/utils";

const tabs = [
  { key: "pmc", label: "PMC" },
  { key: "load", label: "Load" },
  { key: "efficiency", label: "Efficiency" },
  { key: "zones", label: "Power zones" },
] as const;

const zoneSeries = [
  { key: "Recovery", label: "Recovery", color: "#64748b" },
  { key: "Endurance", label: "Endurance", color: "#22c55e" },
  { key: "Tempo", label: "Tempo", color: "#06b6d4" },
  { key: "Sweet Spot", label: "Sweet Spot", color: "#f59e0b" },
  { key: "Threshold", label: "Threshold", color: "#fb7185" },
  { key: "VO2 Max", label: "VO2 Max", color: "#a855f7" },
  { key: "Anaerobic Capacity", label: "Anaerobic Capacity", color: "#ef4444" },
] as const;

export default async function AnalyticsPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string; period?: string }>;
}) {
  const token = await requireSession();
  const params = await searchParams;
  const tab = tabs.some((item) => item.key === params.tab) ? (params.tab as (typeof tabs)[number]["key"]) : "pmc";
  const period = analyticsPeriods.includes(params.period as AnalyticsPeriod)
    ? (params.period as AnalyticsPeriod)
    : "6 Months";

  const [pmc, load, efficiency, eftp, powerZones] = await Promise.all([
    getPmcSummary(token, period),
    getLoadSummary(token, period),
    getEfficiencySummary(token, period),
    getEftpSummary(token, period),
    getPowerZoneSummary(token, period),
  ]);

  const latestPmc = pmc.data.at(-1);
  const latestLoad = load.data.at(-1);
  const latestEfficiency = efficiency.data.at(-1);
  const latestEftp = eftp.data.at(-1);

  return (
    <PageShell kicker="Analytics" title="Performance trends">
      <div className="flex flex-wrap gap-2">
        {tabs.map((item) => (
          <Link
            key={item.key}
            href={`/analytics?tab=${item.key}&period=${encodeURIComponent(period)}`}
            className={cn(
              "rounded-full border px-4 py-2 text-sm transition",
              tab === item.key
                ? "border-sky-300 bg-sky-400 text-slate-950"
                : "border-white/10 bg-white/4 text-white/65 hover:bg-white/8",
            )}
          >
            {item.label}
          </Link>
        ))}
      </div>

      <div className="flex flex-wrap gap-2">
        {analyticsPeriods.map((item) => (
          <Link
            key={item}
            href={`/analytics?tab=${tab}&period=${encodeURIComponent(item)}`}
            className={cn(
              "rounded-full border px-3 py-1.5 text-xs transition",
              period === item
                ? "border-cyan-300 bg-cyan-300/15 text-cyan-200"
                : "border-white/10 text-white/55 hover:bg-white/8",
            )}
          >
            {item}
          </Link>
        ))}
      </div>

      <div className="grid gap-4 md:grid-cols-4">
        <MetricCard label="CTL" value={String(latestPmc?.CTL ?? "--")} detail="Current fitness" />
        <MetricCard label="ATL" value={String(latestPmc?.ATL ?? "--")} detail="Current fatigue" tone="warn" />
        <MetricCard label="TSB" value={String(latestPmc?.TSB ?? "--")} detail="Current balance" tone="accent" />
        <MetricCard label="eFTP" value={formatMetric(latestEftp?.eftp, " W")} detail={`Latest ${period.toLowerCase()} block`} />
      </div>

      {tab === "pmc" ? (
        <div className="space-y-4">
          <Card className="space-y-5">
            <SectionTitle
              eyebrow="PMC"
              title="Fitness, fatigue, and form"
              description="D3 performance management chart with CTL, ATL, TSB, and daily load across the selected period."
            />
            <PmcChart data={pmc.data} />
          </Card>
          <div className="grid gap-4 lg:grid-cols-[320px_1fr]">
            <Card className="space-y-5">
              <SectionTitle eyebrow="Context" title="Latest PMC point" />
              <div className="rounded-2xl border border-white/8 bg-white/4 p-4">
                <p className="text-sm text-white/50">Training stress</p>
                <p className="mt-2 text-3xl font-semibold">{latestPmc?.TSS ?? "--"}</p>
              </div>
            </Card>
            <Card className="space-y-5">
              <SectionTitle eyebrow="Narrative" title="Load absorption read" />
              <div className="rounded-2xl border border-white/8 bg-white/4 p-4">
                <p className="text-sm leading-6 text-white/65">
                  CTL at {latestPmc?.CTL ?? "--"} with ATL at {latestPmc?.ATL ?? "--"} leaves a balance of{" "}
                  {latestPmc?.TSB ?? "--"}. This is the cleanest high-level indicator of load absorption in the app.
                </p>
              </div>
            </Card>
          </div>
        </div>
      ) : null}

      {tab === "load" ? (
        <div className="grid gap-4 xl:grid-cols-[1.15fr_0.85fr]">
          <Card className="space-y-5">
            <SectionTitle
              eyebrow="Weekly load"
              title="Load and intensity"
              description="Selected weekly read model from the v2 load summary."
            />
            <TrendChart
              data={load.data}
              series={[
                { key: "load", label: "Load", color: "#38bdf8" },
                { key: "intensity", label: "Intensity", color: "#f59e0b" },
                { key: "npower", label: "Normalized power", color: "#34d399" },
              ]}
            />
          </Card>
          <Card className="space-y-5">
            <SectionTitle eyebrow="Latest week" title={latestLoad?.group ?? "No data"} />
            <div className="grid gap-3 sm:grid-cols-2">
              <MetricCard label="Load" value={String(latestLoad?.load ?? "--")} />
              <MetricCard label="Duration" value={formatDuration(latestLoad?.duration)} />
              <MetricCard label="Distance" value={formatDistance(latestLoad?.distance)} />
              <MetricCard label="Elevation" value={formatMetric(latestLoad?.elevation, " m")} />
            </div>
          </Card>
        </div>
      ) : null}

      {tab === "efficiency" ? (
        <div className="grid gap-4 xl:grid-cols-[1.15fr_0.85fr]">
          <Card className="space-y-5">
            <SectionTitle
              eyebrow="Efficiency"
              title="Overall, ride, and virtual ride efficiency"
              description="Three-series comparison across the current summary window."
            />
            <TrendChart
              data={efficiency.data}
              series={[
                { key: "eff", label: "Overall", color: "#38bdf8" },
                { key: "eff_ride", label: "Ride", color: "#34d399" },
                { key: "eff_vride", label: "Virtual ride", color: "#f59e0b" },
              ]}
            />
          </Card>
          <Card className="space-y-5">
            <SectionTitle eyebrow="Threshold" title="Estimated FTP trend" />
            <TrendChart
              data={eftp.data}
              series={[{ key: "eftp", label: "eFTP", color: "#a855f7" }]}
              className="pt-2"
            />
            <div className="rounded-2xl border border-white/8 bg-white/4 p-4">
              <p className="text-sm text-white/50">Latest efficiency</p>
              <p className="mt-2 text-3xl font-semibold">{latestEfficiency?.eff?.toFixed(2) ?? "--"}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <Badge>Ride {latestEfficiency?.eff_ride?.toFixed(2) ?? "--"}</Badge>
                <Badge>Virtual {latestEfficiency?.eff_vride?.toFixed(2) ?? "--"}</Badge>
              </div>
            </div>
          </Card>
        </div>
      ) : null}

      {tab === "zones" ? (
        <div className="grid gap-4 xl:grid-cols-[1.15fr_0.85fr]">
          <Card className="space-y-5">
            <SectionTitle
              eyebrow="Distribution"
              title="Power zone mix by week"
              description="Stacked view of time spent across the power profile."
            />
            <StackedBars data={powerZones.data} series={[...zoneSeries]} />
          </Card>
          <Card className="space-y-5">
            <SectionTitle eyebrow="Latest week" title={powerZones.data.at(-1)?.group ?? "No data"} />
            <div className="space-y-3">
              {zoneSeries.map((item) => (
                <div key={item.key} className="flex items-center justify-between rounded-2xl border border-white/8 bg-white/4 p-4 text-sm">
                  <div className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: item.color }} />
                    <span className="text-white/70">{item.label}</span>
                  </div>
                  <span className="text-white">
                    {formatDuration(Number(powerZones.data.at(-1)?.[item.key] ?? 0))}
                  </span>
                </div>
              ))}
            </div>
          </Card>
        </div>
      ) : null}
    </PageShell>
  );
}
