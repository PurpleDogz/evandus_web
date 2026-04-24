"use client";

import { addWeeks, format, isToday } from "date-fns";
import {
  CalendarClock,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  LoaderCircle,
  Plus,
} from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState, useTransition } from "react";

import { CalendarEventDrawer } from "@/components/calendar-event-drawer";
import { CalendarItemEditor, type EditorState } from "@/components/calendar-item-editor";
import { SportSelectorTabs } from "@/components/sport-selector-tabs";
import { Badge, Card, SectionTitle } from "@/components/ui";
import { ViewToggle } from "@/components/view-toggle";
import {
  type CalendarTimelineEvent,
  type CalendarTimelineResponse,
  type CalendarWorkoutType,
} from "@/lib/api/calendar";
import {
  asDate,
  buildQueryString,
  buildWeekRows,
  coerceScope,
  coerceType,
  formatDateKey,
  getDisplayType,
  getEventDistance,
  getEventDuration,
  getEventLoad,
  getEventPalette,
  getWeekRangeLabel,
  matchesScopeFilter,
  matchesTypeFilter,
  scopeFilters,
  sportFilters,
  type CalendarScope,
} from "@/lib/calendar-ui";
import { cn, formatDistance, formatDuration } from "@/lib/utils";

export function CalendarWorkspace({
  timeline,
  focusWeekStart,
  initialType,
  initialScope,
}: {
  timeline: CalendarTimelineResponse;
  focusWeekStart: string;
  initialType: string;
  initialScope: CalendarScope;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [selectedEvent, setSelectedEvent] = useState<CalendarTimelineEvent | null>(null);
  const [editor, setEditor] = useState<EditorState | null>(null);
  const [isRefreshing, startRefresh] = useTransition();

  const selectedType = coerceType(searchParams.get("type"), initialType);
  const selectedScope = coerceScope(searchParams.get("scope"), initialScope);
  const filteredEvents = timeline.data.filter(
    (event) => matchesTypeFilter(event, selectedType) && matchesScopeFilter(event, selectedScope),
  );
  const weeks = buildWeekRows(filteredEvents, focusWeekStart, timeline.included.plans);
  const focusWeek = weeks.find((week) => week.isFocusWeek) ?? weeks[1] ?? weeks[0];
  const review = timeline.included.review;
  const baseQuery = buildQueryString(new URLSearchParams(searchParams.toString()), {
    week: focusWeekStart,
    type: selectedType,
    scope: selectedScope,
  });

  function replaceQuery(updates: Record<string, string | null | undefined>) {
    const query = buildQueryString(new URLSearchParams(searchParams.toString()), updates);
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
  }

  function shiftWeek(direction: -1 | 1) {
    const nextWeek = format(addWeeks(asDate(focusWeekStart), direction), "yyyy-MM-dd");
    replaceQuery({ week: nextWeek });
  }

  function resetWeek() {
    replaceQuery({ week: formatDateKey(new Date()) });
  }

  function refreshData() {
    startRefresh(() => {
      router.refresh();
    });
  }

  return (
    <div className="space-y-6">
      <Card className="space-y-4 border-white/12 bg-[linear-gradient(180deg,rgba(8,18,34,0.98),rgba(4,10,18,0.98))]">
        <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
          <ViewToggle
            items={[
              { href: baseQuery ? `/activities?${baseQuery}` : "/activities", label: "List" },
              {
                href: baseQuery ? `/activities/calendar?${baseQuery}` : "/activities/calendar",
                label: "Calendar",
                active: true,
              },
              { href: baseQuery ? `/plan?${baseQuery}` : "/plan", label: "Plan" },
            ]}
          />

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => shiftWeek(-1)}
              className="inline-flex items-center gap-2 rounded-full border border-white/10 px-4 py-2 text-sm text-white/68 transition hover:bg-white/6 hover:text-white"
            >
              <ChevronLeft className="h-4 w-4" />
              Prev
            </button>
            <button
              type="button"
              onClick={resetWeek}
              className="inline-flex items-center gap-2 rounded-full border border-white/10 px-4 py-2 text-sm text-white/68 transition hover:bg-white/6 hover:text-white"
            >
              <CalendarDays className="h-4 w-4" />
              Current
            </button>
            <button
              type="button"
              onClick={() => shiftWeek(1)}
              className="inline-flex items-center gap-2 rounded-full border border-white/10 px-4 py-2 text-sm text-white/68 transition hover:bg-white/6 hover:text-white"
            >
              Next
              <ChevronRight className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setEditor({ mode: "create", date: formatDateKey(new Date()) })}
              className="inline-flex items-center gap-2 rounded-full bg-sky-400 px-4 py-2 text-sm font-semibold text-slate-950 transition hover:bg-sky-300"
            >
              <Plus className="h-4 w-4" />
              Add item
            </button>
          </div>
        </div>

        <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
          <div className="space-y-2">
            <p className="text-xs uppercase tracking-[0.28em] text-white/42">Focus week</p>
            <div>
              <p className="text-2xl font-semibold text-white">{getWeekRangeLabel(focusWeek.start)}</p>
              <p className="mt-1 text-sm text-white/55">
                Week {focusWeek.isoWeek} · {focusWeek.totals.completed} completed · {focusWeek.totals.planned} planned
              </p>
            </div>
          </div>

          <div className="space-y-3">
            <SportSelectorTabs
              items={sportFilters.map((item) => ({
                ...item,
                count: timeline.data.filter(
                  (event) =>
                    matchesScopeFilter(event, selectedScope) &&
                    (item.value === "All" || matchesTypeFilter(event, item.value)),
                ).length,
              }))}
              value={selectedType}
              onChange={(value) => replaceQuery({ type: value })}
            />
            <div className="flex flex-wrap gap-2">
              {scopeFilters.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => replaceQuery({ scope: option.value })}
                  className={cn(
                    "rounded-full border px-3 py-1.5 text-xs transition",
                    option.value === selectedScope
                      ? "border-white/18 bg-white/10 text-white"
                      : "border-white/10 bg-white/3 text-white/55 hover:bg-white/7 hover:text-white",
                  )}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </Card>

      <Card className="overflow-hidden p-0">
        <div className="overflow-x-auto">
          <div className="min-w-[1080px]">
            <div className="grid grid-cols-[280px_repeat(7,minmax(0,1fr))] border-b border-white/10 bg-[#07121f]">
              <div className="border-r border-white/10 px-5 py-4 text-xs uppercase tracking-[0.3em] text-white/38">
                Week summary
              </div>
              {focusWeek.days.map((day) => (
                <div key={formatDateKey(day.date)} className="border-r border-white/10 px-4 py-4 text-center last:border-r-0">
                  <p className="text-[11px] uppercase tracking-[0.28em] text-white/38">{format(day.date, "EEE")}</p>
                  <p className={cn("mt-2 text-base font-semibold", isToday(day.date) ? "text-cyan-200" : "text-white")}>
                    {format(day.date, "d")}
                  </p>
                </div>
              ))}
            </div>

            {weeks.map((week) => (
              <div
                key={formatDateKey(week.start)}
                className={cn(
                  "grid grid-cols-[280px_repeat(7,minmax(0,1fr))] border-b border-white/10 last:border-b-0",
                  week.isFocusWeek && "bg-white/[0.015]",
                )}
              >
                <div className="border-r border-white/10 bg-[#081423] px-5 py-5">
                  <div className="space-y-4">
                    <div>
                      <p className="text-xs uppercase tracking-[0.3em] text-white/38">Week {week.isoWeek}</p>
                      <p className="mt-2 text-xl font-semibold text-white">{getWeekRangeLabel(week.start)}</p>
                      <p className="mt-1 text-sm text-white/55">{week.planSummary ?? "No plan summary yet"}</p>
                    </div>
                    <div className="grid grid-cols-2 gap-3 text-sm text-white/68">
                      <MetricPanel label="Load" value={String(week.totals.load)} />
                      <MetricPanel label="Time" value={formatDuration(week.totals.duration)} />
                      <MetricPanel label="Done" value={String(week.totals.completed)} />
                      <MetricPanel label="Planned" value={String(week.totals.planned)} />
                    </div>
                  </div>
                </div>

                {week.days.map((day) => (
                  <div
                    key={formatDateKey(day.date)}
                    className={cn("border-r border-white/10 p-3 last:border-r-0", isToday(day.date) && "bg-cyan-300/[0.035]")}
                  >
                    <div className="mb-3 flex items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-medium text-white">{format(day.date, "EEEE")}</p>
                        <p className="text-xs text-white/45">{format(day.date, "d MMM")}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setEditor({ mode: "create", date: formatDateKey(day.date) })}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/10 text-white/60 transition hover:bg-white/8 hover:text-white"
                        aria-label={`Add item for ${format(day.date, "EEEE d MMM")}`}
                      >
                        <Plus className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="space-y-2">
                      {day.items.length > 0 ? (
                        day.items.map((item) => (
                          <CalendarTile key={item.id} item={item} onClick={() => setSelectedEvent(item)} />
                        ))
                      ) : (
                        <button
                          type="button"
                          onClick={() => setEditor({ mode: "create", date: formatDateKey(day.date) })}
                          className="flex min-h-28 w-full flex-col items-center justify-center rounded-3xl border border-dashed border-white/12 bg-white/[0.025] text-center text-sm text-white/42 transition hover:border-white/22 hover:bg-white/[0.045] hover:text-white/62"
                        >
                          <CalendarClock className="mb-2 h-4 w-4" />
                          Add planned item
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>
      </Card>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] 2xl:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)_minmax(0,1fr)]">
        <Card className="space-y-5 border-white/12 bg-[linear-gradient(180deg,rgba(8,18,34,0.98),rgba(4,10,18,0.98))]">
          <SectionTitle
            eyebrow="Current block"
            title={review?.title ?? "Weekly review"}
            description={review?.desc ?? "Three-week planning view with completed and planned work in one surface."}
          />
          <div className="grid gap-3 sm:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
            <div className="rounded-2xl border border-white/8 bg-white/4 p-4">
              <p className="text-xs uppercase tracking-[0.24em] text-white/42">Cycle</p>
              <p className="mt-2 text-2xl font-semibold text-white">{review?.cycle.theme ?? "Build"}</p>
              <p className="mt-1 text-sm text-white/60">
                {review?.cycle.plan ?? "Plan"} · week {review?.cycle.position ?? "--"} of {review?.cycle.length ?? "--"}
              </p>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <MetricPanel label="Daily load" value={review?.daily_load ?? "--"} />
              <MetricPanel label="Status" value={review?.indicator == null ? "--" : `${review.indicator}%`} />
            </div>
          </div>
          <div className="rounded-2xl border border-white/8 bg-white/4 p-4 text-sm text-white/62">
            {review?.range_desc ?? "Use this calendar to compare completed sessions against the current plan window."}
          </div>
        </Card>

        <Card className="space-y-4">
          <SectionTitle eyebrow="Legend" title="Calendar states" />
          <div className="space-y-3 text-sm text-white/65">
            <div className="flex items-center justify-between rounded-2xl border border-white/8 bg-white/4 px-4 py-3">
              <span>Completed activity</span>
              <Badge className="bg-emerald-400/12 text-emerald-100">Done</Badge>
            </div>
            <div className="flex items-center justify-between rounded-2xl border border-white/8 bg-white/4 px-4 py-3">
              <span>Planned session</span>
              <Badge className="bg-white/8 text-white/75">Planned</Badge>
            </div>
            <div className="rounded-2xl border border-dashed border-white/12 bg-white/3 px-4 py-3 text-white/55">
              Use the plus buttons in each day cell to add planned items directly into the week grid.
            </div>
          </div>
        </Card>

        <Card className="space-y-4 xl:col-span-2 2xl:col-span-1">
          <SectionTitle eyebrow="Plan weeks" title="Window summary" />
          <div className="grid gap-3 md:grid-cols-3">
            {weeks.map((week) => (
              <button
                key={week.isoWeek}
                type="button"
                onClick={() => replaceQuery({ week: formatDateKey(week.start) })}
                className={cn(
                  "block w-full rounded-2xl border px-4 py-4 text-left transition",
                  week.isFocusWeek
                    ? "border-cyan-300/45 bg-cyan-300/10"
                    : "border-white/8 bg-white/4 hover:bg-white/7",
                )}
              >
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-medium text-white">Week {week.isoWeek} · {getWeekRangeLabel(week.start)}</p>
                    <p className="mt-1 text-xs text-white/55">{week.planSummary ?? "No plan summary yet"}</p>
                  </div>
                  <Badge>{week.totals.completed + week.totals.planned} items</Badge>
                </div>
              </button>
            ))}
          </div>
        </Card>
      </div>

      {selectedEvent ? (
        <CalendarEventDrawer
          event={selectedEvent}
          onClose={() => setSelectedEvent(null)}
          onEdit={(item) => {
            setSelectedEvent(null);
            setEditor({ mode: "edit", item, date: formatDateKey(item.start_time) });
          }}
          onDeleted={() => {
            setSelectedEvent(null);
            refreshData();
          }}
        />
      ) : null}

      {editor ? (
        <CalendarItemEditor
          key={editor.mode === "edit" ? `edit-${editor.item.id}` : `create-${editor.date}`}
          editor={editor}
          workoutTypes={timeline.meta.capabilities.workout_types as CalendarWorkoutType[]}
          onClose={() => setEditor(null)}
          onSaved={() => {
            setEditor(null);
            refreshData();
          }}
        />
      ) : null}

      {isRefreshing ? (
        <div className="fixed bottom-24 right-4 z-30 inline-flex items-center gap-2 rounded-full border border-white/10 bg-slate-950/92 px-4 py-2 text-sm text-white/75 shadow-lg">
          <LoaderCircle className="h-4 w-4 animate-spin" />
          Refreshing calendar
        </div>
      ) : null}
    </div>
  );
}

function CalendarTile({
  item,
  onClick,
}: {
  item: CalendarTimelineEvent;
  onClick: () => void;
}) {
  const palette = getEventPalette(item);
  const duration = getEventDuration(item);
  const load = getEventLoad(item);
  const distance = getEventDistance(item);

  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "w-full rounded-3xl border p-3 text-left transition hover:-translate-y-0.5 hover:shadow-[0_18px_34px_-24px_rgba(15,23,42,0.85)]",
        palette.border,
        item.kind === "calendar_item" ? "border-dashed" : "border-solid",
      )}
      style={{ backgroundImage: palette.surface }}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] uppercase tracking-[0.28em] text-white/42">{format(asDate(item.start_time), "HH:mm")}</p>
          <p className="mt-1 line-clamp-2 text-sm font-medium text-white">{item.title}</p>
        </div>
        <Badge className={cn("shrink-0 border-transparent", palette.badge)}>
          {item.kind === "activity" ? "Done" : "Plan"}
        </Badge>
      </div>

      <div className="mt-3 flex flex-wrap gap-2 text-xs text-white/58">
        <span>{getDisplayType(item)}</span>
        {duration ? <span>{formatDuration(duration)}</span> : null}
        {distance ? <span>{formatDistance(distance)}</span> : null}
        {load ? <span>Load {load}</span> : null}
      </div>
    </button>
  );
}

function MetricPanel({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-2xl border border-white/8 bg-white/4 p-3">
      <p className="text-xs uppercase tracking-[0.24em] text-white/38">{label}</p>
      <p className="mt-2 text-lg font-semibold text-white">{value}</p>
    </div>
  );
}
