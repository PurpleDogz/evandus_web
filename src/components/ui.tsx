import Link from "next/link";
import type { ComponentPropsWithoutRef, ReactNode } from "react";

import { cn } from "@/lib/utils";

export function PageShell({
  title,
  kicker,
  action,
  children,
}: {
  title: string;
  kicker?: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="space-y-8">
      <div className="flex flex-col gap-4 border-b border-white/10 pb-6 lg:flex-row lg:items-end lg:justify-between">
        <div className="space-y-2">
          {kicker ? <p className="text-xs uppercase tracking-[0.3em] text-sky-300/80">{kicker}</p> : null}
          <h1 className="text-3xl font-semibold tracking-tight text-white sm:text-4xl">{title}</h1>
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

export function Card({
  className,
  children,
}: ComponentPropsWithoutRef<"div">) {
  return (
    <div
      className={cn(
        "rounded-3xl border border-white/10 bg-white/5 p-5 shadow-[0_24px_80px_-36px_rgba(15,23,42,0.9)] backdrop-blur",
        className,
      )}
    >
      {children}
    </div>
  );
}

export function MetricCard({
  label,
  value,
  detail,
  tone = "default",
}: {
  label: string;
  value: string;
  detail?: string;
  tone?: "default" | "accent" | "warn";
}) {
  return (
    <Card
      className={cn(
        "space-y-2",
        tone === "accent" && "bg-sky-500/10",
        tone === "warn" && "bg-amber-500/10",
      )}
    >
      <p className="text-sm text-white/60">{label}</p>
      <p className="text-3xl font-semibold text-white">{value}</p>
      {detail ? <p className="text-sm text-white/60">{detail}</p> : null}
    </Card>
  );
}

export function SectionTitle({
  eyebrow,
  title,
  description,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
}) {
  return (
    <div className="space-y-1">
      {eyebrow ? <p className="text-xs uppercase tracking-[0.3em] text-cyan-300/80">{eyebrow}</p> : null}
      <h2 className="text-xl font-semibold text-white">{title}</h2>
      {description ? <p className="text-sm text-white/60">{description}</p> : null}
    </div>
  );
}

export function Badge({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs font-medium text-white/70",
        className,
      )}
    >
      {children}
    </span>
  );
}

export function PrimaryLink({
  href,
  children,
}: {
  href: string;
  children: ReactNode;
}) {
  return (
    <Link
      href={href}
      className="inline-flex items-center rounded-full bg-sky-400 px-4 py-2 text-sm font-semibold text-slate-950 transition hover:bg-sky-300"
    >
      {children}
    </Link>
  );
}
