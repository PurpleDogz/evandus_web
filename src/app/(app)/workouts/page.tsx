import Link from "next/link";

import { Card, PageShell, PrimaryLink, SectionTitle } from "@/components/ui";
import { getWorkoutSummary, getWorkouts } from "@/lib/api/workouts";
import { requireSession } from "@/lib/auth";
import { formatDateTime, formatDuration } from "@/lib/utils";

export default async function WorkoutsPage() {
  const token = await requireSession();
  const [workouts, summary] = await Promise.all([getWorkouts(token), getWorkoutSummary(token)]);

  return (
    <PageShell kicker="Library" title="Workouts" action={<PrimaryLink href="/workouts/autotrain">Open AutoTrain</PrimaryLink>}>
      <div className="grid gap-4 xl:grid-cols-[1.1fr_0.9fr]">
        <Card className="space-y-5">
          <SectionTitle eyebrow="Browse" title="Workout library" />
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {workouts.data.map((workout) => (
              <Link
                key={workout.data.id}
                href={`/workouts/${workout.data.id}`}
                className="rounded-3xl border border-white/8 bg-white/4 p-4 transition hover:bg-white/8"
              >
                <p className="text-sm text-white/50">{workout.data.family}</p>
                <p className="mt-2 text-lg font-semibold text-white">{workout.data.name}</p>
                <div className="mt-4 space-y-1 text-sm text-white/60">
                  <p>{workout.data.duration}</p>
                  <p>{workout.data.dominant_zone}</p>
                  <p>Load {workout.data.load} • Difficulty {workout.data.difficulty}</p>
                </div>
              </Link>
            ))}
          </div>
        </Card>

        <Card className="space-y-5">
          <SectionTitle eyebrow="Compliance" title="Workout completions" />
          <div className="space-y-3">
            {summary.data.activities.slice(0, 7).map((activity) => (
              <div key={`${activity.activity_id}-${activity.time}`} className="rounded-2xl border border-white/8 bg-white/4 p-4">
                <p className="font-medium text-white">{activity.workout_name}</p>
                <p className="mt-1 text-sm text-white/55">{formatDateTime(activity.time)}</p>
                <div className="mt-3 flex flex-wrap gap-4 text-sm text-white/60">
                  <span>{activity.status}</span>
                  <span>{activity.zone}</span>
                  <span>{formatDuration(activity.elapsed_time)}</span>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </PageShell>
  );
}
