import { Badge, Card, MetricCard, PageShell, SectionTitle } from "@/components/ui";
import { getUserProfile } from "@/lib/api/athlete";
import { requireSession } from "@/lib/auth";
import { formatDuration } from "@/lib/utils";

export default async function AccountProfilePage() {
  const token = await requireSession();
  const profile = await getUserProfile(token);

  return (
    <PageShell kicker="Account" title="Profile and preferences">
      <div className="grid gap-4 md:grid-cols-4">
        <MetricCard label="FTP" value={`${profile.athlete.ftp} W`} />
        <MetricCard label="LTHR" value={`${profile.athlete.lthr} bpm`} />
        <MetricCard label="Weight" value={`${profile.athlete.weight} kg`} />
        <MetricCard label="Weekly target" value={formatDuration(profile.plan.weekly_seconds)} />
      </div>

      <div className="grid gap-4 xl:grid-cols-[1fr_1fr]">
        <Card className="space-y-5">
          <SectionTitle eyebrow="Athlete" title={profile.athlete.name} description={profile.athlete.username} />
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-2xl border border-white/8 bg-white/4 p-4">
              <p className="text-sm text-white/50">Timezone</p>
              <p className="mt-2 text-white">{profile.athlete.timezone}</p>
            </div>
            <div className="rounded-2xl border border-white/8 bg-white/4 p-4">
              <p className="text-sm text-white/50">Units</p>
              <p className="mt-2 text-white">{profile.athlete.unit_distance} / {profile.athlete.unit_weight}</p>
            </div>
          </div>
        </Card>

        <Card className="space-y-5">
          <SectionTitle eyebrow="Plan + integrations" title={profile.plan.plan_name} />
          <div className="flex flex-wrap gap-2">
            {profile.integrations.map((integration) => (
              <Badge key={integration}>{integration}</Badge>
            ))}
          </div>
          <div className="space-y-2 text-sm text-white/60">
            <p>Available plans</p>
            <div className="flex flex-wrap gap-2">
              {profile.available_plans.map((plan) => (
                <Badge key={plan}>{plan}</Badge>
              ))}
            </div>
          </div>
        </Card>
      </div>
    </PageShell>
  );
}
