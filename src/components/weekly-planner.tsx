"use client";

import { useMemo, useState } from "react";
import { format, isToday, parseISO } from "date-fns";
import { ArrowRight, CalendarDays, ChevronRight, Flag, Target, TimerReset, X } from "lucide-react";

import { Badge, Card } from "@/components/ui";
import { cn, formatDuration, formatMetric } from "@/lib/utils";

export type WeeklyPlannerEvent = {
  id: string;
  title: string;
  timeLabel: string;
  category: string;
  kind: "activity" | "calendar_item";
  durationSeconds: number;
  load: number;
  intensityLabel: string;
  summary: string;
};

export type WeeklyPlannerDay = {
  date: string;
  shortLabel: string;
  dayNumber: string;
  isToday: boolean;
  completedCount: number;
  plannedCount: number;
  totalDurationSeconds: number;
  totalLoad: number;
  expectedIntensityLabel: string;
  intensityScore: number;
  primaryLabel: string;
  secondaryLabel: string;
  coachNote: string;
  events: WeeklyPlannerEvent[];
};

type WeeklyPlannerProps = {
  title: string;
  rangeLabel: string;
  progressLabel: string;
  progressValueLabel: string;
  progressMeta: string;
  progressPercent: number;
  cycleLabel: string;
  cycleMeta: string;
  coachMessage: string;
  days: WeeklyPlannerDay[];
};

function getCategoryTone(category: string, kind: WeeklyPlannerEvent["kind"]) {
  const value = category.toLowerCase();

  if (kind === "activity") return "border-emerald-400/35 bg-emerald-400/10 text-emerald-100";
  if (value.includes("rest")) return "border-slate-200/15 bg-slate-200/10 text-slate-100";
  if (value.includes("sick")) return "border-amber-300/30 bg-amber-400/12 text-amber-100";
  if (value.includes("run")) return "border-orange-300/35 bg-orange-400/12 text-orange-100";
  if (value.includes("ride")) return "border-sky-300/35 bg-sky-400/12 text-sky-100";
  if (value.includes("swim")) return "border-cyan-300/35 bg-cyan-400/12 text-cyan-100";
  if (value.includes("weights")) return "border-fuchsia-300/35 bg-fuchsia-400/12 text-fuchsia-100";

  return "border-white/12 bg-white/8 text-white/80";
}

function getIntensityTone(score: number) {
  if (score >= 80) return "border-rose-300/30 bg-rose-400/12 text-rose-100";
  if (score >= 60) return "border-amber-300/30 bg-amber-400/12 text-amber-100";
  if (score >= 35) return "border-sky-300/30 bg-sky-400/12 text-sky-100";
  return "border-emerald-300/30 bg-emerald-400/12 text-emerald-100";
}

function DayDialog({
  day,
  onClose,
}: {
  day: WeeklyPlannerDay;
  onClose: () => void;
}) {
  const headlineStats = useMemo(
    () => [
      { label: "Expected intensity", value: day.expectedIntensityLabel },
      { label: "Planned load", value: formatMetric(day.totalLoad) },
      { label: "Planned time", value: formatDuration(day.totalDurationSeconds) },
      { label: "Sessions", value: `${day.completedCount} done / ${day.plannedCount} planned` },
    ],
    [day],
  );

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/72 p-4 backdrop-blur-sm sm:items-center">
      <div className="max-h-[90vh] w-full max-w-3xl overflow-auto rounded-[2rem] border border-white/12 bg-[linear-gradient(180deg,rgba(10,18,31,0.98),rgba(8,14,24,0.98))] shadow-2xl shadow-slate-950/80">
        <div className="sticky top-0 flex items-start justify-between gap-4 border-b border-white/10 bg-slate-950/80 px-6 py-5 backdrop-blur">
          <div>
            <p className="text-xs uppercase tracking-[0.28em] text-cyan-200/75">{day.shortLabel}</p>
            <h3 className="mt-2 text-2xl font-semibold text-white">{day.primaryLabel}</h3>
            <p className="mt-2 text-sm text-white/60">{day.coachNote}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full border border-white/10 bg-white/6 p-2 text-white/70 transition hover:bg-white/10 hover:text-white"
            aria-label="Close day details"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-6 px-6 py-6">
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {headlineStats.map((stat) => (
              <div key={stat.label} className="rounded-3xl border border-white/10 bg-white/5 p-4">
                <p className="text-xs uppercase tracking-[0.2em] text-white/40">{stat.label}</p>
                <p className="mt-3 text-lg font-semibold text-white">{stat.value}</p>
              </div>
            ))}
          </div>

          <div className="rounded-3xl border border-cyan-300/12 bg-cyan-300/8 p-5">
            <p className="text-xs uppercase tracking-[0.24em] text-cyan-100/75">Day guidance</p>
            <p className="mt-3 text-sm leading-6 text-white/75">{day.secondaryLabel}</p>
          </div>

          <div className="space-y-3">
            <p className="text-xs uppercase tracking-[0.24em] text-white/40">Sessions and planned items</p>
            {day.events.length ? (
              day.events.map((event) => (
                <div key={event.id} className={cn("rounded-3xl border p-4", getCategoryTone(event.category, event.kind))}>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="text-base font-semibold">{event.title}</p>
                      <p className="mt-1 text-xs uppercase tracking-[0.2em] opacity-70">
                        {event.kind === "activity" ? "Completed" : "Planned"} - {event.category}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2 text-xs">
                      <span className="rounded-full border border-white/12 bg-black/10 px-2.5 py-1">{event.timeLabel}</span>
                      <span className="rounded-full border border-white/12 bg-black/10 px-2.5 py-1">{event.intensityLabel}</span>
                      <span className="rounded-full border border-white/12 bg-black/10 px-2.5 py-1">
                        {formatDuration(event.durationSeconds)}
                      </span>
                      <span className="rounded-full border border-white/12 bg-black/10 px-2.5 py-1">
                        Load {formatMetric(event.load)}
                      </span>
                    </div>
                  </div>
                  <p className="mt-3 text-sm leading-6 opacity-80">{event.summary}</p>
                </div>
              ))
            ) : (
              <div className="rounded-3xl border border-white/10 bg-white/5 p-4 text-sm text-white/60">
                No items for this day yet.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export function WeeklyPlanner({
  title,
  rangeLabel,
  progressLabel,
  progressValueLabel,
  progressMeta,
  progressPercent,
  cycleLabel,
  cycleMeta,
  coachMessage,
  days,
}: WeeklyPlannerProps) {
  const [activeDay, setActiveDay] = useState<WeeklyPlannerDay | null>(null);

  return (
    <>
      <Card className="overflow-hidden border-cyan-300/15 bg-[linear-gradient(145deg,rgba(11,30,48,0.95),rgba(9,17,29,0.92))] p-0">
        <div className="border-b border-white/10 bg-[radial-gradient(circle_at_top_left,rgba(56,189,248,0.16),transparent_38%),linear-gradient(180deg,rgba(255,255,255,0.03),rgba(255,255,255,0))] px-6 py-6 sm:px-7">
          <div className="flex flex-col gap-5 xl:flex-row xl:items-end xl:justify-between">
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <Badge className="border-cyan-300/20 bg-cyan-300/10 text-cyan-100">Weekly planner</Badge>
                <Badge>{rangeLabel}</Badge>
              </div>
              <div>
                <h2 className="text-3xl font-semibold tracking-tight text-white sm:text-[2.2rem]">{title}</h2>
                <p className="mt-2 max-w-3xl text-sm leading-6 text-white/65">{coachMessage}</p>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-[1.6rem] border border-white/10 bg-white/6 p-4">
                <div className="flex items-center gap-2 text-xs uppercase tracking-[0.28em] text-cyan-200/75">
                  <Target className="h-4 w-4" />
                  Progress
                </div>
                <p className="mt-3 text-2xl font-semibold text-white">{progressValueLabel}</p>
                <p className="mt-1 text-sm text-white/55">{progressLabel}</p>
                <div className="mt-4 h-3 overflow-hidden rounded-full bg-white/10">
                  <div
                    className="h-full rounded-full bg-[linear-gradient(90deg,#22c55e,#38bdf8,#f59e0b)] transition-[width]"
                    style={{ width: `${Math.max(6, progressPercent)}%` }}
                  />
                </div>
                <p className="mt-2 text-xs text-white/45">{progressMeta}</p>
              </div>

              <div className="rounded-[1.6rem] border border-white/10 bg-white/6 p-4">
                <div className="flex items-center gap-2 text-xs uppercase tracking-[0.28em] text-cyan-200/75">
                  <TimerReset className="h-4 w-4" />
                  Cycle
                </div>
                <p className="mt-3 text-2xl font-semibold text-white">{cycleLabel}</p>
                <p className="mt-1 text-sm text-white/55">{cycleMeta}</p>
                <div className="mt-4 inline-flex items-center gap-2 rounded-full border border-white/10 bg-slate-950/45 px-3 py-1.5 text-xs text-white/60">
                  <Flag className="h-3.5 w-3.5 text-cyan-200" />
                  Training structure in view
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="px-6 py-6 sm:px-7">
          <div className="mb-4 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-sm text-white/55">
              <CalendarDays className="h-4 w-4 text-cyan-200" />
              Day-by-day training shape
            </div>
            <div className="hidden items-center gap-2 text-xs uppercase tracking-[0.22em] text-white/35 sm:flex">
              Tap a day for details
              <ChevronRight className="h-4 w-4" />
            </div>
          </div>

          <div className="grid gap-3 lg:grid-cols-7">
            {days.map((day) => (
              <button
                key={day.date}
                type="button"
                onClick={() => setActiveDay(day)}
                className={cn(
                  "group rounded-[1.75rem] border border-white/10 bg-[linear-gradient(180deg,rgba(255,255,255,0.05),rgba(255,255,255,0.02))] p-4 text-left transition hover:border-cyan-300/30 hover:bg-white/8 focus:outline-none focus:ring-2 focus:ring-cyan-300/40",
                  day.isToday && "border-cyan-300/35 bg-cyan-300/10 shadow-[0_18px_60px_-40px_rgba(56,189,248,0.8)]",
                )}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs uppercase tracking-[0.24em] text-white/40">{day.shortLabel}</p>
                    <p className="mt-2 text-3xl font-semibold text-white">{day.dayNumber}</p>
                  </div>
                  {day.isToday ? (
                    <span className="rounded-full border border-cyan-300/25 bg-cyan-300/12 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.22em] text-cyan-100">
                      Today
                    </span>
                  ) : null}
                </div>

                <div className="mt-5">
                  <p className="line-clamp-2 text-sm font-medium text-white">{day.primaryLabel}</p>
                </div>

                <div className="mt-4">
                  <span
                    className={cn(
                      "inline-flex rounded-full border px-2.5 py-1 text-xs font-medium",
                      getIntensityTone(day.intensityScore),
                    )}
                  >
                    {day.expectedIntensityLabel} intensity
                  </span>
                </div>

                <div className="mt-4 text-xs text-white/55">
                  {formatDuration(day.totalDurationSeconds)} · {day.events.length} item{day.events.length === 1 ? "" : "s"}
                </div>

                <div className="mt-3 inline-flex items-center gap-1 text-xs text-cyan-100/85">
                  Open details
                  <ArrowRight className="h-3.5 w-3.5" />
                </div>
              </button>
            ))}
          </div>
        </div>
      </Card>

      {activeDay ? <DayDialog day={activeDay} onClose={() => setActiveDay(null)} /> : null}
    </>
  );
}

export function buildWeeklyPlannerRangeLabel(days: WeeklyPlannerDay[]) {
  if (!days.length) return "";

  const start = parseISO(days[0].date);
  const end = parseISO(days[days.length - 1].date);
  const sameMonth = format(start, "MMM") === format(end, "MMM");

  return sameMonth ? `${format(start, "d")}-${format(end, "d MMM")}` : `${format(start, "d MMM")}-${format(end, "d MMM")}`;
}

export function makeWeeklyPlannerDay(date: Date): WeeklyPlannerDay {
  return {
    date: format(date, "yyyy-MM-dd"),
    shortLabel: format(date, "EEE"),
    dayNumber: format(date, "d"),
    isToday: isToday(date),
    completedCount: 0,
    plannedCount: 0,
    totalDurationSeconds: 0,
    totalLoad: 0,
    expectedIntensityLabel: "Recovery",
    intensityScore: 20,
    primaryLabel: "Open for planning",
    secondaryLabel: "No sessions or planned items yet.",
    coachNote: "This day is still clear, so it can absorb a session or stay easy depending on the week.",
    events: [],
  };
}
