import Link from "next/link";

import { Badge, Card, PageShell, PrimaryLink, SectionTitle } from "@/components/ui";
import { getActivities } from "@/lib/api/activities";
import { requireSession } from "@/lib/auth";
import { formatDateTime, formatDistance, formatDuration } from "@/lib/utils";

export default async function ActivitiesPage() {
  const token = await requireSession();
  const activities = await getActivities(token, 14);

  return (
    <PageShell
      kicker="Explorer"
      title="Activities"
      action={<PrimaryLink href="/activities/calendar">Open calendar</PrimaryLink>}
    >
      <Card className="space-y-5">
        <SectionTitle
          eyebrow="Live data"
          title="Recent sessions"
          description="This first pass uses the v2 query endpoint as the explorer read model."
        />
        <div className="overflow-hidden rounded-3xl border border-white/10">
          <table className="min-w-full divide-y divide-white/10 text-left text-sm">
            <thead className="bg-white/4 text-white/55">
              <tr>
                <th className="px-4 py-3 font-medium">Session</th>
                <th className="px-4 py-3 font-medium">Type</th>
                <th className="px-4 py-3 font-medium">Distance</th>
                <th className="px-4 py-3 font-medium">Duration</th>
                <th className="px-4 py-3 font-medium">Load</th>
                <th className="px-4 py-3 font-medium">Intensity</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {activities.data.map(({ data }) => (
                <tr key={data.id} className="bg-slate-950/20 transition hover:bg-white/4">
                  <td className="px-4 py-4">
                    <Link href={`/activities/${data.id}`} className="block">
                      <p className="font-medium text-white">{data.name}</p>
                      <p className="mt-1 text-xs text-white/50">{formatDateTime(data.time)}</p>
                    </Link>
                  </td>
                  <td className="px-4 py-4"><Badge>{data.type}</Badge></td>
                  <td className="px-4 py-4 text-white/70">{formatDistance(data.distance)}</td>
                  <td className="px-4 py-4 text-white/70">{formatDuration(data.moving_time)}</td>
                  <td className="px-4 py-4 text-white/70">{data.load}</td>
                  <td className="px-4 py-4 text-white/70">{data.intensity}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </PageShell>
  );
}
