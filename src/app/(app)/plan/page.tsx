import { Card, MetricCard, PageShell, SectionTitle } from "@/components/ui";
import { getPlan } from "@/lib/api/plans";
import { requireSession } from "@/lib/auth";
import { formatDuration } from "@/lib/utils";

export default async function PlanPage() {
  const token = await requireSession();
  const plan = await getPlan(token);

  return (
    <PageShell kicker="Planning" title="Weekly plan">
      <div className="grid gap-4 md:grid-cols-3">
        <MetricCard label="Target" value={formatDuration(plan.target_seconds)} />
        <MetricCard label="Remaining" value={formatDuration(plan.remaining_seconds)} />
        <MetricCard label="Cycle theme" value={plan.cycle.theme} />
      </div>

      <Card className="space-y-5">
        <SectionTitle
          eyebrow={plan.name}
          title={`${plan.cycle.plan} block, week ${plan.cycle.position} of ${plan.cycle.length}`}
          description={`Current period: ${plan.period}`}
        />
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
          {plan.data.map((row) => (
            <div key={String(row.group)} className="rounded-2xl border border-white/8 bg-white/4 p-4">
              <p className="text-sm text-white/50">{row.group as string}</p>
              <div className="mt-3 space-y-2 text-sm text-white/65">
                {Object.entries(row)
                  .filter(([key]) => key !== "group")
                  .map(([key, value]) => (
                    <div key={key} className="flex justify-between gap-3">
                      <span>{key}</span>
                      <span className="text-white">{formatDuration(Number(value))}</span>
                    </div>
                  ))}
              </div>
            </div>
          ))}
        </div>
      </Card>
    </PageShell>
  );
}
