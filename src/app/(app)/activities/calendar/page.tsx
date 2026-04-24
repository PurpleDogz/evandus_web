import { addWeeks, endOfWeek, format, isValid, parseISO, startOfWeek } from "date-fns";

import { CalendarWorkspace } from "@/components/calendar-workspace";
import { PageShell } from "@/components/ui";
import { getCalendarTimeline } from "@/lib/api/calendar";
import { requireSession } from "@/lib/auth";

function resolveFocusWeek(value?: string) {
  if (value) {
    const parsed = parseISO(value);
    if (isValid(parsed)) {
      return startOfWeek(parsed, { weekStartsOn: 1 });
    }
  }

  return startOfWeek(new Date(), { weekStartsOn: 1 });
}

export default async function CalendarPage({
  searchParams,
}: {
  searchParams: Promise<{ week?: string; type?: string; scope?: string }>;
}) {
  const token = await requireSession();
  const params = await searchParams;
  const focusWeek = resolveFocusWeek(params.week);
  const focusWeekStart = format(focusWeek, "yyyy-MM-dd");
  const rangeStart = format(addWeeks(focusWeek, -1), "yyyy-MM-dd");
  const rangeEnd = format(endOfWeek(addWeeks(focusWeek, 1), { weekStartsOn: 1 }), "yyyy-MM-dd");
  const timeline = await getCalendarTimeline(token, {
    startDate: rangeStart,
    endDate: rangeEnd,
  });

  return (
    <PageShell kicker="Planning" title="Calendar">
      <CalendarWorkspace
        timeline={timeline}
        focusWeekStart={focusWeekStart}
        initialType={params.type ?? "All"}
        initialScope={params.scope === "planned" || params.scope === "completed" ? params.scope : "all"}
      />
    </PageShell>
  );
}
