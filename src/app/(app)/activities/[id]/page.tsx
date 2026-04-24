import Link from "next/link";
import { ArrowLeft } from "lucide-react";

import { ActivityHrDecouplingChart } from "@/components/activity-hr-decoupling-chart";
import { ActivityTimeseriesChart } from "@/components/activity-timeseries-chart";
import { ZoneBars } from "@/components/charts";
import { Badge, Card, MetricCard, PageShell, SectionTitle } from "@/components/ui";
import { getActivityDetail } from "@/lib/api/activities";
import { getUserProfile } from "@/lib/api/athlete";
import { requireSession } from "@/lib/auth";
import { formatDateTime, formatDistance, formatDuration } from "@/lib/utils";

export default async function ActivityDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const token = await requireSession();
  const { id } = await params;
  const [activity, profile] = await Promise.all([getActivityDetail(token, Number(id)), getUserProfile(token)]);

  const powerZones = (activity.included.zones?.power ?? []).map(([label, value]) => ({ label, value }));
  const peaks = activity.included.peaks?.power_curve?.slice(0, 8) ?? [];
  const streams = activity.included.streams?.data ?? [];
  const athleteMaxHeartRate = profile.athlete.hrm;

  return (
    <PageShell
      kicker="Activity detail"
      title={activity.data.name}
      action={
        <Link
          href="/activities"
          className="inline-flex items-center gap-2 rounded-full border border-white/10 px-4 py-2 text-sm text-white/72 transition hover:bg-white/6 hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          Back
        </Link>
      }
    >
      <div className="grid gap-4 lg:grid-cols-4">
        <MetricCard label="Distance" value={formatDistance(activity.data.distance)} />
        <MetricCard label="Duration" value={formatDuration(activity.data.moving_time)} />
        <MetricCard label="Load" value={String(activity.data.load)} />
        <MetricCard label="Intensity" value={`${activity.data.intensity}%`} />
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.05fr_0.95fr]">
        <Card className="space-y-5">
          <SectionTitle eyebrow="Summary" title="Session context" />
          <div className="flex flex-wrap gap-2">
            <Badge>{activity.data.type}</Badge>
            <Badge>{activity.data.major_power_zone}</Badge>
            {activity.data.linked_workout_status ? <Badge>{activity.data.linked_workout_status}</Badge> : null}
          </div>
          <p className="text-sm text-white/60">{activity.data.description || "No activity description was provided."}</p>
          <div className="grid gap-4 sm:grid-cols-2">
            <DetailItem label="Started" value={formatDateTime(activity.data.time)} />
            <DetailItem label="Normalized power" value={`${activity.data.power_normalized} W`} />
            <DetailItem label="Average power" value={`${activity.data.power_average} W`} />
            <DetailItem label="Max power" value={`${activity.data.power_max} W`} />
            <DetailItem label="Elevation gain" value={`${activity.data.elevation_gain} m`} />
            <DetailItem label="Average cadence" value={`${activity.data.average_cadence ?? "--"} rpm`} />
          </div>
          {activity.data.external_reference ? (
            <Link href={activity.data.external_reference} target="_blank" className="text-sm text-sky-300">
              Open source activity
            </Link>
          ) : null}
        </Card>

        <Card className="space-y-5">
          <SectionTitle
            eyebrow="Highlights"
            title="Power and workout context"
            description="The legacy activity page centered on time-series inspection, peak context, and workout linkage."
          />
          <div className="grid gap-3 sm:grid-cols-2">
            <DetailItem label="eFTP" value={`${activity.data.eftp} W`} />
            <DetailItem label="FTP" value={`${activity.data.ftp} W`} />
            <DetailItem label="Difficulty" value={String(activity.data.difficulty)} />
            <DetailItem label="Calories" value={String(activity.data.calories)} />
            <DetailItem label="Speed avg" value={String(activity.data.speed_average)} />
            <DetailItem label="Speed max" value={String(activity.data.speed_max)} />
          </div>
          <div className="rounded-3xl border border-white/8 bg-white/4 p-4 text-sm leading-6 text-white/62">
            Hover any stream for point inspection, then drag across the profile to zoom into a segment. This follows the old server-side activity detail workflow instead of the previous single mini chart.
          </div>
        </Card>
      </div>

      <Card className="space-y-5">
        <SectionTitle
          eyebrow="Profile"
          title="Time-series analysis"
          description="Stacked D3 traces with synchronized hover and drag-to-zoom, modeled after the legacy activity detail screen."
        />
        <ActivityTimeseriesChart streams={streams} activityType={activity.data.type} />
      </Card>

      <div className="grid gap-4 xl:grid-cols-[0.9fr_1.1fr]">
        <Card className="space-y-5">
          <SectionTitle eyebrow="Zones" title="Power distribution" />
          <ZoneBars items={powerZones} />
        </Card>
        <Card className="space-y-5">
          <SectionTitle eyebrow="Peaks" title="Best efforts" />
          <div className="grid gap-3 sm:grid-cols-2">
            {peaks.map((peak) => (
              <div key={peak.time} className="rounded-2xl border border-white/8 bg-white/4 p-4">
                <p className="text-sm text-white/50">{peak.time}</p>
                <p className="mt-2 text-2xl font-semibold text-white">{peak.power} W</p>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <Card className="space-y-5">
        <SectionTitle
          eyebrow="Aerobic drift"
          title="HR Decoupling"
          description="Modeled on the legacy power-vs-heart-rate drift view, using the activity's power and HR streams in a pure D3 render."
        />
        <ActivityHrDecouplingChart
          streams={streams}
          eftp={activity.data.eftp || activity.data.ftp}
          maxHeartRate={athleteMaxHeartRate}
        />
      </Card>
    </PageShell>
  );
}

function DetailItem({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div>
      <p className="text-sm text-white/50">{label}</p>
      <p className="mt-1 text-white">{value}</p>
    </div>
  );
}
