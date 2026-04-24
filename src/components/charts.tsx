import { scaleLinear, scalePoint } from "d3";

import { cn, formatNumber } from "@/lib/utils";

export function MiniLineChart({
  data,
  dataKey,
  className,
  color = "#38bdf8",
}: {
  data: Array<Record<string, number | string>>;
  dataKey: string;
  className?: string;
  color?: string;
}) {
  if (!data.length) return <div className={cn("h-36 rounded-2xl bg-white/5", className)} />;

  const width = 640;
  const height = 180;
  const values = data.map((row) => Number(row[dataKey] ?? 0));
  const x = scalePoint<number>().domain(data.map((_, index) => index)).range([16, width - 16]);
  const y = scaleLinear()
    .domain([Math.min(...values) * 0.95, Math.max(...values) * 1.05])
    .range([height - 20, 20]);

  const d = data
    .map((row, index) => `${index === 0 ? "M" : "L"} ${x(index)} ${y(Number(row[dataKey] ?? 0))}`)
    .join(" ");

  return (
    <div className={cn("space-y-3", className)}>
      <svg viewBox={`0 0 ${width} ${height}`} className="h-40 w-full">
        <path d={d} fill="none" stroke={color} strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" />
      </svg>
      <div className="flex justify-between text-xs text-white/45">
        <span>{formatNumber(values[0])}</span>
        <span>{formatNumber(values.at(-1))}</span>
      </div>
    </div>
  );
}

export function MultiLineChart({
  data,
  series,
  className,
}: {
  data: Array<Record<string, number | string>>;
  series: Array<{ key: string; label: string; color: string }>;
  className?: string;
}) {
  if (!data.length || !series.length) {
    return <div className={cn("h-56 rounded-2xl bg-white/5", className)} />;
  }

  const width = 920;
  const height = 260;
  const values = data.flatMap((row) => series.map((item) => Number(row[item.key] ?? 0)));
  const minValue = Math.min(...values);
  const maxValue = Math.max(...values);
  const x = scalePoint<number>().domain(data.map((_, index) => index)).range([28, width - 28]);
  const y = scaleLinear()
    .domain([minValue - (maxValue - minValue) * 0.08, maxValue + (maxValue - minValue) * 0.08 || 1])
    .range([height - 26, 18]);

  return (
    <div className={cn("space-y-4", className)}>
      <svg viewBox={`0 0 ${width} ${height}`} className="h-64 w-full">
        {[0.25, 0.5, 0.75].map((ratio) => {
          const yPos = 20 + (height - 46) * ratio;
          return <line key={ratio} x1="24" x2={width - 24} y1={yPos} y2={yPos} stroke="rgba(255,255,255,0.08)" />;
        })}
        {series.map((item) => {
          const d = data
            .map((row, index) => `${index === 0 ? "M" : "L"} ${x(index)} ${y(Number(row[item.key] ?? 0))}`)
            .join(" ");
          return (
            <path
              key={item.key}
              d={d}
              fill="none"
              stroke={item.color}
              strokeWidth="3"
              strokeLinejoin="round"
              strokeLinecap="round"
            />
          );
        })}
      </svg>
      <div className="flex flex-wrap gap-4">
        {series.map((item) => (
          <div key={item.key} className="flex items-center gap-2 text-sm text-white/65">
            <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: item.color }} />
            <span>{item.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function ZoneBars({
  items,
}: {
  items: Array<{ label: string; value: number }>;
}) {
  const total = items.reduce((sum, item) => sum + item.value, 0) || 1;
  return (
    <div className="space-y-3">
      {items.map((item) => (
        <div key={item.label} className="space-y-1">
          <div className="flex justify-between text-sm text-white/70">
            <span>{item.label}</span>
            <span>{formatNumber(item.value)}</span>
          </div>
          <div className="h-2 rounded-full bg-white/8">
            <div
              className="h-2 rounded-full bg-gradient-to-r from-cyan-300 to-sky-500"
              style={{ width: `${(item.value / total) * 100}%` }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}

export function StackedBars({
  data,
  series,
}: {
  data: Array<Record<string, number | string>>;
  series: Array<{ key: string; label: string; color: string }>;
}) {
  if (!data.length) return <div className="h-56 rounded-2xl bg-white/5" />;

  return (
    <div className="space-y-4">
      <div className="space-y-3">
        {data.map((row, index) => {
          const total = series.reduce((sum, item) => sum + Number(row[item.key] ?? 0), 0) || 1;
          return (
            <div key={`${row.group ?? index}`} className="space-y-1">
              <div className="flex items-center justify-between text-sm text-white/65">
                <span>{String(row.group ?? index)}</span>
                <span>{formatNumber(total / 60)} min</span>
              </div>
              <div className="flex h-3 overflow-hidden rounded-full bg-white/8">
                {series.map((item) => {
                  const value = Number(row[item.key] ?? 0);
                  return (
                    <div
                      key={item.key}
                      style={{
                        width: `${(value / total) * 100}%`,
                        backgroundColor: item.color,
                      }}
                    />
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
      <div className="flex flex-wrap gap-4">
        {series.map((item) => (
          <div key={item.key} className="flex items-center gap-2 text-sm text-white/65">
            <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: item.color }} />
            <span>{item.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
