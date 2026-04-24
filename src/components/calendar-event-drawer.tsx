"use client";

import { format } from "date-fns";
import { LoaderCircle, Pencil, Trash2, X } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";

import { Badge } from "@/components/ui";
import { type CalendarTimelineEvent } from "@/lib/api/calendar";
import {
  asDate,
  getCalendarItemId,
  getDisplayType,
  getEventDistance,
  getEventDuration,
  getEventLoad,
  getEventNotes,
  getEventPalette,
  getEventMeta,
  readErrorMessage,
} from "@/lib/calendar-ui";
import { formatDistance, formatDuration, getStatusTone, cn } from "@/lib/utils";

export function CalendarEventDrawer({
  event,
  onClose,
  onEdit,
  onDeleted,
}: {
  event: CalendarTimelineEvent;
  onClose: () => void;
  onEdit: (item: CalendarTimelineEvent) => void;
  onDeleted: () => void;
}) {
  const [isDeleting, setIsDeleting] = useState(false);
  const notes = getEventNotes(event);
  const duration = getEventDuration(event);
  const load = getEventLoad(event);
  const distance = getEventDistance(event);
  const palette = getEventPalette(event);
  const itemId = getCalendarItemId(event);

  async function handleDelete() {
    if (!itemId || isDeleting) return;
    if (!window.confirm("Delete this planned calendar item?")) return;

    setIsDeleting(true);
    const response = await fetch(`/api/calendar/items/${itemId}`, { method: "DELETE" });
    setIsDeleting(false);

    if (!response.ok) {
      toast.error(await readErrorMessage(response));
      return;
    }

    toast.success("Calendar item deleted");
    onDeleted();
  }

  return (
    <div className="fixed inset-0 z-40 bg-slate-950/76 backdrop-blur-sm" onClick={onClose}>
      <aside
        className="absolute inset-y-0 right-0 w-full max-w-xl overflow-y-auto border-l border-white/10 bg-[#07111d] p-6 shadow-[0_0_0_1px_rgba(255,255,255,0.04),0_40px_100px_-40px_rgba(0,0,0,0.95)]"
        onClick={(drawerEvent) => drawerEvent.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="text-xs uppercase tracking-[0.3em] text-white/40">
              {event.kind === "activity" ? "Completed activity" : "Planned item"}
            </p>
            <h2 className="mt-2 text-2xl font-semibold text-white">{event.title}</h2>
            <p className="mt-2 text-sm text-white/58">
              {format(asDate(event.start_time), "EEEE d MMM, h:mm a")}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/10 text-white/65 transition hover:bg-white/7 hover:text-white"
            aria-label="Close details"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-6 rounded-3xl border border-white/10 p-5" style={{ backgroundImage: palette.surface }}>
          <div className="flex flex-wrap gap-2">
            <Badge className={cn("border-transparent", palette.badge)}>{getDisplayType(event)}</Badge>
            <Badge className={cn("border-transparent", getStatusTone(event.status))}>{event.status}</Badge>
            {event.kind === "calendar_item" ? <Badge>Planned</Badge> : <Badge>Completed</Badge>}
          </div>

          <div className="mt-5 grid gap-3 sm:grid-cols-3">
            <MetricPanel label="Duration" value={formatDuration(duration)} />
            <MetricPanel label="Load" value={load == null ? "--" : String(load)} />
            <MetricPanel label="Distance" value={formatDistance(distance)} />
          </div>
        </div>

        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          <MetricPanel label="Starts" value={format(asDate(event.start_time), "EEE d MMM, h:mm a")} />
          <MetricPanel label="Ends" value={format(asDate(event.end_time), "EEE d MMM, h:mm a")} />
          {event.kind === "calendar_item" ? (
            <MetricPanel
              label="Repeat weekly"
              value={getEventMeta(event)?.repeat_weekly ? "Yes" : "No"}
            />
          ) : null}
          {event.kind === "calendar_item" ? (
            <MetricPanel
              label="Created"
              value={
                event.attributes?.created_time
                  ? format(asDate(event.attributes.created_time), "EEE d MMM, h:mm a")
                  : "--"
              }
            />
          ) : null}
        </div>

        {notes ? (
          <div className="mt-6 rounded-3xl border border-white/10 bg-white/4 p-5">
            <p className="text-xs uppercase tracking-[0.28em] text-white/38">Notes</p>
            <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-white/72">{notes}</p>
          </div>
        ) : null}

        <div className="mt-6 flex flex-wrap gap-3">
          {event.kind === "activity" && event.resource?.id ? (
            <Link
              href={`/activities/${event.resource.id}`}
              className="inline-flex items-center gap-2 rounded-full bg-sky-400 px-4 py-2 text-sm font-semibold text-slate-950 transition hover:bg-sky-300"
            >
              Open activity
            </Link>
          ) : null}

          {event.kind === "calendar_item" ? (
            <>
              <button
                type="button"
                onClick={() => onEdit(event)}
                className="inline-flex items-center gap-2 rounded-full border border-white/10 px-4 py-2 text-sm text-white/70 transition hover:bg-white/6 hover:text-white"
              >
                <Pencil className="h-4 w-4" />
                Edit
              </button>
              <button
                type="button"
                onClick={() => { void handleDelete(); }}
                disabled={isDeleting || !itemId}
                className="inline-flex items-center gap-2 rounded-full border border-rose-400/25 px-4 py-2 text-sm text-rose-100 transition hover:bg-rose-400/10 disabled:opacity-60"
              >
                {isDeleting ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
                Delete
              </button>
            </>
          ) : null}
        </div>
      </aside>
    </div>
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
    <div className="rounded-2xl border border-white/8 bg-white/4 p-4">
      <p className="text-xs uppercase tracking-[0.24em] text-white/38">{label}</p>
      <p className="mt-2 text-base font-semibold text-white">{value}</p>
    </div>
  );
}
