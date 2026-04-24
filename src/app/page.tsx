import Link from "next/link";
import { ArrowRight, Calendar, Gauge, Sparkles, Waves } from "lucide-react";

import { PrimaryLink } from "@/components/ui";
import { getSessionToken } from "@/lib/auth";

const features = [
  { icon: Gauge, title: "Daily briefing", desc: "Readiness, load, and next-best action in one glance." },
  { icon: Calendar, title: "Planning workspace", desc: "Weekly cycle context, timeline review, and fast scheduling." },
  { icon: Waves, title: "Explainable analytics", desc: "PMC, peaks, zones, and trend views with clearer hierarchy." },
  { icon: Sparkles, title: "Workout assistant", desc: "Autotrain recommendations with rationale and one-click export." },
];

export default async function Home() {
  const token = await getSessionToken();

  return (
    <main className="min-h-screen px-4 py-8 text-white sm:px-8">
      <div className="mx-auto flex min-h-[92vh] max-w-7xl flex-col justify-between rounded-[2rem] border border-white/10 bg-[linear-gradient(160deg,rgba(10,19,34,0.96),rgba(6,12,23,0.92))] p-6 shadow-2xl shadow-slate-950/60 sm:p-10">
        <header className="flex items-center justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-[0.45em] text-cyan-300/80">Evandus</p>
            <p className="mt-2 text-sm text-white/55">Modern frontend experiment</p>
          </div>
          <div className="flex items-center gap-3">
            <Link href="/login" className="rounded-full border border-white/10 px-4 py-2 text-sm text-white/70">
              Sign in
            </Link>
            <PrimaryLink href={token ? "/dashboard" : "/login"}>
              {token ? "Open dashboard" : "Launch app"}
            </PrimaryLink>
          </div>
        </header>

        <section className="grid gap-12 py-12 lg:grid-cols-[1.2fr_0.8fr] lg:items-end">
          <div className="space-y-8">
            <div className="space-y-5">
              <p className="text-sm uppercase tracking-[0.35em] text-sky-300/75">Training operating system</p>
              <h1 className="max-w-4xl text-5xl font-semibold tracking-tight sm:text-6xl">
                Faster review, cleaner planning, and sharper workout choices.
              </h1>
              <p className="max-w-2xl text-lg leading-8 text-white/65">
                This frontend rebuild keeps Evandus depth intact, but reorganizes it around the workspaces athletes
                actually use every day: dashboard, activities, calendar, analytics, workouts, and plan.
              </p>
            </div>
            <div className="flex flex-wrap gap-4">
              <PrimaryLink href={token ? "/dashboard" : "/login"}>Enter product</PrimaryLink>
              <Link href="/login" className="inline-flex items-center gap-2 text-sm text-white/70">
                Use the live backend
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>

          <div className="rounded-[2rem] border border-cyan-400/20 bg-cyan-400/8 p-6 backdrop-blur">
            <div className="grid gap-4 sm:grid-cols-2">
              {[
                ["Readiness", "73 CTL"],
                ["Fatigue", "67 ATL"],
                ["Balance", "+6 TSB"],
                ["Plan", "Pyramidal"],
              ].map(([label, value]) => (
                <div key={label} className="rounded-2xl border border-white/10 bg-slate-950/40 p-4">
                  <p className="text-sm text-white/50">{label}</p>
                  <p className="mt-2 text-2xl font-semibold">{value}</p>
                </div>
              ))}
            </div>
            <div className="mt-5 rounded-2xl border border-white/10 bg-slate-950/35 p-4">
              <p className="text-sm text-white/50">Today</p>
              <p className="mt-2 text-xl font-semibold">Threshold ride with a short run off the bike.</p>
              <p className="mt-2 text-sm text-white/60">Fresh enough to absorb load. Sync is current. Weekly target is on track.</p>
            </div>
          </div>
        </section>

        <section className="grid gap-4 lg:grid-cols-4">
          {features.map((feature) => {
            const Icon = feature.icon;
            return (
              <div key={feature.title} className="rounded-3xl border border-white/10 bg-white/5 p-5">
                <Icon className="h-5 w-5 text-sky-300" />
                <h2 className="mt-5 text-lg font-semibold">{feature.title}</h2>
                <p className="mt-2 text-sm leading-6 text-white/60">{feature.desc}</p>
              </div>
            );
          })}
        </section>
      </div>
    </main>
  );
}
