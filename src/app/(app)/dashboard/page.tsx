import { eachDayOfInterval, endOfWeek, format, isWithinInterval, parseISO, startOfWeek } from "date-fns";

import { PmcChart } from "@/components/pmc-chart";
import { Badge, Card, MetricCard, PageShell, PrimaryLink, SectionTitle } from "@/components/ui";
import { WeeklyPlanner } from "@/components/weekly-planner";
import { WorkoutZwoPreview } from "@/components/workout-zwo-preview";
import { getPmcSummary } from "@/lib/api/analytics";
import { getAthleteSummary } from "@/lib/api/athlete";
import { getCalendarTimeline } from "@/lib/api/calendar";
import { getPlan } from "@/lib/api/plans";
import { getAutotrain, getWorkoutZwo } from "@/lib/api/workouts";
import { requireSession } from "@/lib/auth";
import { formatDuration, formatMetric, getStatusTone } from "@/lib/utils";
import { parseZwoPreview } from "@/lib/zwo";

function describeIntensity(score: number) {
  if (score >= 80) return "High";
  if (score >= 60) return "Moderate";
  if (score >= 35) return "Steady";
  return "Recovery";
}

function getEventIntensityScore(load: number, durationSeconds: number, category: string, title: string) {
  const value = `${category} ${title}`.toLowerCase();
  if (value.includes("rest")) return 10;
  if (value.includes("threshold") || value.includes("vo2") || value.includes("race")) return 88;
  if (value.includes("tempo") || value.includes("brick") || value.includes("weights")) return 72;
  if (value.includes("run") || value.includes("ride") || value.includes("swim")) return load >= 75 ? 70 : 48;
  if (load > 0) return Math.max(20, Math.min(90, Math.round(load)));
  if (durationSeconds >= 90 * 60) return 64;
  if (durationSeconds >= 45 * 60) return 42;
  return 22;
}

function buildEventSummary(kind: "activity" | "calendar_item", category: string, durationSeconds: number, load: number) {
  const parts = [
    kind === "activity" ? "Completed session." : "Planned session.",
    category ? `${category} focus.` : null,
    durationSeconds > 0 ? `${formatDuration(durationSeconds)} on the calendar.` : null,
    load > 0 ? `Expected load ${formatMetric(load)}.` : null,
  ];

  return parts.filter(Boolean).join(" ");
}

function buildWeeklyPlannerRangeLabel(days: Array<{ date: string }>) {
  if (!days.length) return "";

  const start = parseISO(days[0].date);
  const end = parseISO(days[days.length - 1].date);
  const sameMonth = format(start, "MMM") === format(end, "MMM");

  return sameMonth ? `${format(start, "d")}-${format(end, "d MMM")}` : `${format(start, "d MMM")}-${format(end, "d MMM")}`;
}

function makeWeeklyPlannerDay(date: Date) {
  return {
    date: format(date, "yyyy-MM-dd"),
    shortLabel: format(date, "EEE"),
    dayNumber: format(date, "d"),
    isToday: format(date, "yyyy-MM-dd") === format(new Date(), "yyyy-MM-dd"),
    completedCount: 0,
    plannedCount: 0,
    totalDurationSeconds: 0,
    totalLoad: 0,
    expectedIntensityLabel: "Recovery",
    intensityScore: 20,
    primaryLabel: "Open for planning",
    secondaryLabel: "No sessions or planned items yet.",
    coachNote: "This day is still clear, so it can absorb a session or stay easy depending on the week.",
    events: [] as Array<{
      id: string;
      title: string;
      timeLabel: string;
      category: string;
      kind: "activity" | "calendar_item";
      durationSeconds: number;
      load: number;
      intensityLabel: string;
      summary: string;
    }>,
  };
}

export default async function DashboardPage() {
  const token = await requireSession();
  const [plan, athlete, pmc, timeline, autotrain] = await Promise.all([
    getPlan(token),
    getAthleteSummary(token),
    getPmcSummary(token),
    getCalendarTimeline(token),
    getAutotrain(token),
  ]);

  const recommendation = autotrain.data[0]?.resource.data;
  const recommendationPreview =
    recommendation?.id != null
      ? await getWorkoutZwo(token, recommendation.id)
          .then((xml) => parseZwoPreview(xml))
          .catch(() => null)
      : null;

  const weekStart = startOfWeek(new Date(), { weekStartsOn: 1 });
  const weekEnd = endOfWeek(new Date(), { weekStartsOn: 1 });
  const plannerDays = eachDayOfInterval({ start: weekStart, end: weekEnd }).map(makeWeeklyPlannerDay);

  timeline.data
    .filter((event) =>
      isWithinInterval(parseISO(event.start_time), {
        start: weekStart,
        end: weekEnd,
      }),
    )
    .sort((a, b) => a.start_time.localeCompare(b.start_time))
    .forEach((event) => {
      const dayKey = format(parseISO(event.start_time), "yyyy-MM-dd");
      const day = plannerDays.find((item) => item.date === dayKey);

      if (!day) return;

      const start = parseISO(event.start_time);
      const end = parseISO(event.end_time);
      const durationSeconds =
        event.attributes?.moving_time ??
        event.attributes?.meta?.duration ??
        Math.max(0, Math.round((end.getTime() - start.getTime()) / 1000));
      const loadValue = Number(event.attributes?.load ?? event.attributes?.meta?.load ?? 0);

      day.events.push({
        id: event.id,
        title: event.title,
        timeLabel: format(start, "h:mm a"),
        category: event.category,
        kind: event.kind,
        durationSeconds: Number.isFinite(durationSeconds) ? durationSeconds : 0,
        load: Number.isFinite(loadValue) ? loadValue : 0,
        intensityLabel: describeIntensity(getEventIntensityScore(loadValue, durationSeconds, event.category, event.title)),
        summary: buildEventSummary(event.kind, event.category, durationSeconds, loadValue),
      });
      day.totalDurationSeconds += Number.isFinite(durationSeconds) ? durationSeconds : 0;
      day.totalLoad += Number.isFinite(loadValue) ? loadValue : 0;

      if (event.kind === "activity") {
        day.completedCount += 1;
      } else {
        day.plannedCount += 1;
      }
    });

  plannerDays.forEach((day) => {
    const completed = day.events.filter((event) => event.kind === "activity");
    const planned = day.events.filter((event) => event.kind === "calendar_item");
    const lead = completed[0] ?? planned[0];

    if (!lead) return;

    const intensityScore = day.events.length
      ? Math.max(...day.events.map((event) => getEventIntensityScore(event.load, event.durationSeconds, event.category, event.title)))
      : 20;
    const expectedIntensityLabel = describeIntensity(intensityScore);

    day.primaryLabel = lead.title;
    day.intensityScore = intensityScore;
    day.expectedIntensityLabel = expectedIntensityLabel;
    day.secondaryLabel =
      completed.length > 0
        ? `${completed.length} completed session${completed.length === 1 ? "" : "s"}${planned.length ? `, ${planned.length} still planned.` : "."}`
        : `${planned.length} planned item${planned.length === 1 ? "" : "s"} ready to schedule.`;
    day.coachNote =
      expectedIntensityLabel === "High"
        ? "Key work day. Keep the surrounding sessions easy enough to preserve quality."
        : expectedIntensityLabel === "Moderate"
          ? "Useful stimulus day. Enough load to move the week forward without turning it into a maximal effort."
          : expectedIntensityLabel === "Steady"
            ? "Support day. This is a good spot for aerobic volume, technique, or a controlled build."
            : "Light day. Protect freshness, absorb prior work, and keep the next key session sharp.";
  });

  const completedSeconds = Math.max(0, plan.target_seconds - plan.remaining_seconds + plan.over_seconds);
  const progressPercent = plan.target_seconds > 0 ? Math.min(100, (completedSeconds / plan.target_seconds) * 100) : 0;
  const cycleHours = plan.cycle.hours ? `${plan.cycle.hours} target` : "Weekly target in progress";

  return (
    <PageShell
      kicker="Overview"
      title="Today"
      action={<PrimaryLink href="/activities">Open latest sessions</PrimaryLink>}
    >
      <WeeklyPlanner
        title={`${plan.cycle.plan} week ${plan.cycle.position} of ${plan.cycle.length}`}
        rangeLabel={buildWeeklyPlannerRangeLabel(plannerDays)}
        progressLabel={`Weekly target - ${formatDuration(plan.target_seconds)}`}
        progressValueLabel={formatDuration(completedSeconds)}
        progressMeta={`${formatDuration(plan.remaining_seconds)} remaining${plan.over_seconds > 0 ? ` - ${formatDuration(plan.over_seconds)} over target` : ""}`}
        progressPercent={progressPercent}
        cycleLabel={plan.cycle.theme}
        cycleMeta={`${cycleHours} - ${plan.period}`}
        coachMessage={
          timeline.included.review?.desc ??
          "A clearer weekly rhythm, built around the sessions that matter most right now."
        }
        days={plannerDays}
      />

      <div className="grid gap-4 xl:grid-cols-[1.1fr_0.9fr]">
        <Card className="overflow-hidden bg-[linear-gradient(135deg,rgba(56,189,248,0.14),rgba(15,23,42,0.85))]">
          <div className="grid gap-6 lg:grid-cols-[1fr_auto]">
            <div className="space-y-4">
              <Badge className={getStatusTone(athlete.training_status)}>{athlete.training_status}</Badge>
              <div>
                <h2 className="text-3xl font-semibold">{athlete.display_name}</h2>
                <p className="mt-2 max-w-xl text-white/65">
                  {athlete.training_plan} block, {athlete.fitness_balance} balance, and a current 7-day load of{" "}
                  {athlete.seven_day_load}. Today is set up for a productive session rather than a passive check-in.
                </p>
              </div>
            </div>
            <div className="grid gap-3 text-right text-sm text-white/65">
              <div>
                <p>FTP</p>
                <p className="text-2xl font-semibold text-white">{athlete.ftp} W</p>
              </div>
              <div>
                <p>Run threshold</p>
                <p className="text-2xl font-semibold text-white">{athlete.running_threshold}</p>
              </div>
            </div>
          </div>
        </Card>

        <div className="grid gap-4 sm:grid-cols-2">
          <MetricCard label="Fitness" value={formatMetric(athlete.fitness)} detail="CTL trend" />
          <MetricCard label="Fatigue" value={formatMetric(athlete.fatigue)} detail="ATL trend" tone="warn" />
          <MetricCard label="Balance" value={athlete.fitness_balance} detail="TSB" tone="accent" />
          <MetricCard label="3 day load" value={formatMetric(athlete.three_day_load)} detail="Recent stress" />
        </div>
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.1fr_0.9fr]">
        <Card>
          <SectionTitle
            eyebrow="Load"
            title="PMC trend"
            description="Six months of training stress, fitness, fatigue, and balance."
          />
          <div className="mt-6">
            <PmcChart data={pmc.data.slice(-42)} showLoadBars={false} />
          </div>
        </Card>

        <Card className="space-y-5">
          <SectionTitle
            eyebrow="Recommendation"
            title={recommendation?.name ?? "No recommendation"}
            description="AutoTrain suggestion based on the current athlete state."
          />
          {recommendation ? (
            <>
              <div className="grid gap-3 sm:grid-cols-3">
                <MetricCard label="Duration" value={recommendation.duration} />
                <MetricCard label="Load" value={String(recommendation.load)} />
                <MetricCard label="Zone" value={recommendation.dominant_zone} />
              </div>
              {recommendationPreview ? (
                <WorkoutZwoPreview preview={recommendationPreview} ftp={athlete.ftp} />
              ) : null}
              <p className="text-sm text-white/60">
                Recommended as the base option today. It sits in the{" "}
                {recommendation.dominant_zone.toLowerCase()} lane with difficulty {recommendation.difficulty}.
              </p>
              <div className="flex flex-wrap gap-3">
                <PrimaryLink href={`/workouts/${recommendation.id}`}>Open workout</PrimaryLink>
                <PrimaryLink href="/workouts/autotrain">See alternatives</PrimaryLink>
              </div>
            </>
          ) : (
            <p className="text-sm text-white/60">No workout recommendations were returned.</p>
          )}
        </Card>
      </div>

    </PageShell>
  );
}
