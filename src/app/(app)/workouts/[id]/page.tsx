import Link from "next/link";

import { WorkoutZwoPreview } from "@/components/workout-zwo-preview";
import { Card, MetricCard, PageShell, SectionTitle } from "@/components/ui";
import { getAthleteSummary } from "@/lib/api/athlete";
import { getWorkout } from "@/lib/api/workouts";
import { getWorkoutZwo } from "@/lib/api/workouts";
import { requireSession } from "@/lib/auth";
import { parseZwoPreview } from "@/lib/zwo";

export default async function WorkoutDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const token = await requireSession();
  const { id } = await params;
  const workoutId = Number(id);
  const [workout, athlete, workoutXml] = await Promise.all([
    getWorkout(token, workoutId),
    getAthleteSummary(token),
    getWorkoutZwo(token, workoutId).catch(() => null),
  ]);
  const workoutPreview = workoutXml ? parseZwoPreview(workoutXml) : null;

  return (
    <PageShell kicker="Workout detail" title={workout.data.name}>
      <div className="grid gap-4 md:grid-cols-4">
        <MetricCard label="Duration" value={workout.data.duration} />
        <MetricCard label="Load" value={String(workout.data.load)} />
        <MetricCard label="Intensity" value={`${workout.data.intensity}%`} />
        <MetricCard label="Difficulty" value={String(workout.data.difficulty)} />
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.1fr_0.9fr]">
        <Card className="space-y-5">
          <SectionTitle eyebrow={workout.data.family} title="Workout profile" description={workout.data.family_group} />
          {workoutPreview ? (
            <WorkoutZwoPreview preview={workoutPreview} ftp={athlete.ftp} />
          ) : (
            <p className="text-sm text-white/60">Workout preview unavailable.</p>
          )}
        </Card>
        <Card className="space-y-5">
          <SectionTitle eyebrow="Usage" title="Planning actions" description={workout.data.description || "No additional workout description."} />
          <p className="text-sm text-white/60">
            Completed {workout.included.history?.times_completed ?? 0} times. Dominant zone is {workout.data.dominant_zone}.
          </p>
          <div className="flex flex-wrap gap-3">
            <Link href={`/api/workouts/${id}/download`} className="rounded-full bg-sky-400 px-4 py-2 text-sm font-semibold text-slate-950">
              Download ZWO
            </Link>
            <Link href={`/api/workouts/${id}/download?format=per_second`} className="rounded-full border border-white/10 px-4 py-2 text-sm text-white/70">
              Download per second
            </Link>
          </div>
        </Card>
      </div>
    </PageShell>
  );
}
