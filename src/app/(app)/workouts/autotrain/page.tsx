import Link from "next/link";

import { WorkoutZwoPreview } from "@/components/workout-zwo-preview";
import { Card, PageShell, SectionTitle } from "@/components/ui";
import { getAthleteSummary } from "@/lib/api/athlete";
import { getAutotrain, getWorkoutZwo } from "@/lib/api/workouts";
import { requireSession } from "@/lib/auth";
import { parseZwoPreview } from "@/lib/zwo";

export default async function AutotrainPage() {
  const token = await requireSession();
  const [recommendations, athlete] = await Promise.all([
    getAutotrain(token),
    getAthleteSummary(token),
  ]);
  const recommendationPreviews = await Promise.all(
    recommendations.data.map(async (entry) => {
      const xml = await getWorkoutZwo(token, entry.resource.data.id).catch(() => null);
      return [entry.resource.data.id, xml ? parseZwoPreview(xml) : null] as const;
    }),
  );
  const previewByWorkoutId = new Map(recommendationPreviews);

  return (
    <PageShell kicker="Assistant" title="AutoTrain">
      <div className="grid gap-4 lg:grid-cols-3">
        {recommendations.data.map((entry) => (
          <Card key={entry.slot} className="space-y-5">
            <SectionTitle eyebrow={entry.slot} title={entry.resource.data.name} description={entry.resource.data.family} />
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-2xl border border-white/8 bg-white/4 p-4">
                <p className="text-sm text-white/50">Duration</p>
                <p className="mt-2 text-xl font-semibold">{entry.resource.data.duration}</p>
              </div>
              <div className="rounded-2xl border border-white/8 bg-white/4 p-4">
                <p className="text-sm text-white/50">Load</p>
                <p className="mt-2 text-xl font-semibold">{entry.resource.data.load}</p>
              </div>
            </div>
            {previewByWorkoutId.get(entry.resource.data.id) ? (
              <WorkoutZwoPreview
                preview={previewByWorkoutId.get(entry.resource.data.id)!}
                ftp={athlete.ftp}
              />
            ) : null}
            <p className="text-sm text-white/60">
              Positioned as the {entry.slot} option. Dominant zone is {entry.resource.data.dominant_zone} with intensity{" "}
              {entry.resource.data.intensity}%.
            </p>
            <Link href={`/workouts/${entry.resource.data.id}`} className="text-sm font-medium text-sky-300">
              Open detail
            </Link>
          </Card>
        ))}
      </div>
    </PageShell>
  );
}
