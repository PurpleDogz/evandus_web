"use client";

import { addMinutes, format, parseISO } from "date-fns";
import { CheckCircle2, LoaderCircle, X } from "lucide-react";
import { FormEvent, useState } from "react";
import { toast } from "sonner";

import {
  calendarItemCategories,
  type CalendarItemCategory,
  type CalendarItemMeta,
  type CalendarTimelineEvent,
  type CalendarWorkoutType,
} from "@/lib/api/calendar";
import {
  formatDateTimeInput,
  getCalendarItemId,
  getEventDuration,
  getEventMeta,
  getEventNotes,
  readErrorMessage,
} from "@/lib/calendar-ui";
import { cn } from "@/lib/utils";

export type EditorState =
  | {
      mode: "create";
      date: string;
    }
  | {
      mode: "edit";
      date: string;
      item: CalendarTimelineEvent;
    };

export function CalendarItemEditor({
  editor,
  workoutTypes,
  onClose,
  onSaved,
}: {
  editor: EditorState;
  workoutTypes: CalendarWorkoutType[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const initialValues = getInitialValues(editor);
  const [title, setTitle] = useState(initialValues.title);
  const [category, setCategory] = useState<CalendarItemCategory>(initialValues.category);
  const [startTime, setStartTime] = useState(initialValues.startTime);
  const [durationMinutes, setDurationMinutes] = useState(initialValues.durationMinutes);
  const [load, setLoad] = useState(initialValues.load);
  const [notes, setNotes] = useState(initialValues.notes);
  const [repeatWeekly, setRepeatWeekly] = useState(initialValues.repeatWeekly);
  const [completed, setCompleted] = useState(initialValues.completed);
  const [workoutType, setWorkoutType] = useState<CalendarWorkoutType>(initialValues.workoutType);
  const [isSaving, setIsSaving] = useState(false);

  async function handleSubmit(formEvent: FormEvent<HTMLFormElement>) {
    formEvent.preventDefault();

    if (!title.trim()) {
      toast.error("Title is required");
      return;
    }

    if (!startTime) {
      toast.error("Start time is required");
      return;
    }

    const start = parseISO(startTime);
    if (Number.isNaN(start.getTime())) {
      toast.error("Start time is invalid");
      return;
    }

    const minutes = Math.max(15, Number(durationMinutes) || 60);
    const end = addMinutes(start, minutes);
    const meta: CalendarItemMeta = {
      duration: minutes * 60,
      load: load === "" ? null : Number(load),
      repeat_weekly: repeatWeekly,
      completed,
    };

    if (category === "Workout") {
      meta.workout_type = workoutType;
      meta.type = "manual";
    }

    const payload = {
      title: title.trim(),
      category,
      start_time: format(start, "yyyy-MM-dd'T'HH:mm:ss"),
      end_time: format(end, "yyyy-MM-dd'T'HH:mm:ss"),
      notes: notes.trim() || null,
      meta,
    };

    const endpoint =
      editor.mode === "edit"
        ? `/api/calendar/items/${getCalendarItemId(editor.item)}`
        : "/api/calendar/items";
    const method = editor.mode === "edit" ? "PATCH" : "POST";

    if (editor.mode === "edit" && endpoint.endsWith("/null")) {
      toast.error("Calendar item id is missing");
      return;
    }

    let response: Response;

    try {
      setIsSaving(true);
      response = await fetch(endpoint, {
        method,
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });
    } catch {
      setIsSaving(false);
      toast.error("Calendar request failed");
      return;
    }

    setIsSaving(false);

    if (!response.ok) {
      toast.error(await readErrorMessage(response));
      return;
    }

    toast.success(editor.mode === "edit" ? "Calendar item updated" : "Calendar item created");
    onSaved();
  }

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 p-4 backdrop-blur-sm" onClick={onClose}>
      <div
        className="mx-auto mt-10 max-w-3xl rounded-[32px] border border-white/10 bg-[#07111d] p-6 shadow-[0_40px_100px_-40px_rgba(0,0,0,0.95)]"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-[0.3em] text-white/40">
              {editor.mode === "edit" ? "Edit item" : "New planned item"}
            </p>
            <h2 className="mt-2 text-2xl font-semibold text-white">
              {editor.mode === "edit" ? editor.item.title : "Add to calendar"}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/10 text-white/65 transition hover:bg-white/7 hover:text-white"
            aria-label="Close editor"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form className="mt-6 space-y-5" onSubmit={(event) => { void handleSubmit(event); }}>
          <div className="space-y-2">
            <span className="text-sm text-white/68">Status</span>
            <div className="inline-flex rounded-full border border-white/10 bg-white/[0.04] p-1">
              <button
                type="button"
                onClick={() => setCompleted(false)}
                className={cn(
                  "rounded-full px-4 py-2 text-sm font-medium transition",
                  !completed
                    ? "bg-white text-slate-950 shadow-[0_10px_30px_-18px_rgba(255,255,255,0.85)]"
                    : "bg-transparent text-white/50 hover:text-white/75",
                )}
              >
                Planned
              </button>
              <button
                type="button"
                onClick={() => setCompleted(true)}
                className={cn(
                  "rounded-full px-4 py-2 text-sm font-medium transition",
                  completed
                    ? "bg-white text-slate-950 shadow-[0_10px_30px_-18px_rgba(255,255,255,0.85)]"
                    : "bg-transparent text-white/50 hover:text-white/75",
                )}
              >
                Completed
              </button>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block space-y-2 sm:col-span-2">
              <span className="text-sm text-white/68">Title</span>
              <input
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                className="w-full rounded-2xl border border-white/10 bg-white/4 px-4 py-3 text-sm text-white outline-none transition focus:border-cyan-300"
              />
            </label>

            <label className="block space-y-2">
              <span className="text-sm text-white/68">Category</span>
              <select
                value={category}
                onChange={(event) => setCategory(event.target.value as CalendarItemCategory)}
                className="w-full rounded-2xl border border-white/10 bg-white/4 px-4 py-3 text-sm text-white outline-none transition focus:border-cyan-300"
              >
                {calendarItemCategories.map((item) => (
                  <option key={item} value={item} className="bg-slate-950">
                    {item}
                  </option>
                ))}
              </select>
            </label>

            <label className="block space-y-2">
              <span className="text-sm text-white/68">Start time</span>
              <input
                type="datetime-local"
                value={startTime}
                onChange={(event) => setStartTime(event.target.value)}
                className="w-full rounded-2xl border border-white/10 bg-white/4 px-4 py-3 text-sm text-white outline-none transition focus:border-cyan-300"
              />
            </label>

            <label className="block space-y-2">
              <span className="text-sm text-white/68">Duration (minutes)</span>
              <input
                type="number"
                min={15}
                step={5}
                value={durationMinutes}
                onChange={(event) => setDurationMinutes(event.target.value)}
                className="w-full rounded-2xl border border-white/10 bg-white/4 px-4 py-3 text-sm text-white outline-none transition focus:border-cyan-300"
              />
            </label>

            <label className="block space-y-2">
              <span className="text-sm text-white/68">Planned load</span>
              <input
                type="number"
                min={0}
                step={1}
                value={load}
                onChange={(event) => setLoad(event.target.value)}
                className="w-full rounded-2xl border border-white/10 bg-white/4 px-4 py-3 text-sm text-white outline-none transition focus:border-cyan-300"
              />
            </label>

            {category === "Workout" ? (
              <label className="block space-y-2 sm:col-span-2">
                <span className="text-sm text-white/68">Workout type</span>
                <select
                  value={workoutType}
                  onChange={(event) => setWorkoutType(event.target.value as CalendarWorkoutType)}
                  className="w-full rounded-2xl border border-white/10 bg-white/4 px-4 py-3 text-sm text-white outline-none transition focus:border-cyan-300"
                >
                  {workoutTypes.map((item) => (
                    <option key={item} value={item} className="bg-slate-950">
                      {item}
                    </option>
                  ))}
                </select>
              </label>
            ) : null}

            <label className="block space-y-2 sm:col-span-2">
              <span className="text-sm text-white/68">Notes</span>
              <textarea
                rows={4}
                value={notes}
                onChange={(event) => setNotes(event.target.value)}
                className="w-full rounded-3xl border border-white/10 bg-white/4 px-4 py-3 text-sm text-white outline-none transition focus:border-cyan-300"
              />
            </label>
          </div>

          <div className="flex flex-wrap gap-4">
            <label className="inline-flex items-center gap-2 text-sm text-white/68">
              <input
                type="checkbox"
                checked={repeatWeekly}
                onChange={(event) => setRepeatWeekly(event.target.checked)}
                className="h-4 w-4 rounded border-white/20 bg-white/4"
              />
              Repeat weekly
            </label>
          </div>

          <div className="flex flex-wrap justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center gap-2 rounded-full border border-white/10 px-4 py-2 text-sm text-white/68 transition hover:bg-white/6 hover:text-white"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="inline-flex items-center gap-2 rounded-full bg-sky-400 px-4 py-2 text-sm font-semibold text-slate-950 transition hover:bg-sky-300 disabled:opacity-70"
            >
              {isSaving ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
              {editor.mode === "edit" ? "Save changes" : "Create item"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function getInitialValues(editor: EditorState) {
  const item = editor.mode === "edit" ? editor.item : null;
  const meta = getEventMeta(item);
  const durationSeconds = getEventDuration(item) ?? 3600;

  return {
    title: item?.title ?? "",
    category: (item?.category as CalendarItemCategory | undefined) ?? "Ride",
    startTime: item ? formatDateTimeInput(item.start_time) : `${editor.date}T06:00`,
    durationMinutes: String(Math.max(15, Math.round(durationSeconds / 60))),
    load: meta?.load == null ? "" : String(meta.load),
    notes: getEventNotes(item) ?? "",
    repeatWeekly: Boolean(meta?.repeat_weekly),
    completed: Boolean(meta?.completed),
    workoutType: (meta?.workout_type as CalendarWorkoutType | undefined) ?? "Ride",
  };
}
