"use client";

import {
  axisBottom,
  axisLeft,
  bisector,
  curveBasis,
  line as d3Line,
  pointer,
  scaleLinear,
  scaleTime,
  select,
} from "d3";
import { format, parseISO } from "date-fns";
import { useEffect, useMemo, useRef, useState } from "react";

import { cn } from "@/lib/utils";

type TrendDatum = Record<string, number | string | undefined>;

type PreparedTrendPoint = TrendDatum & {
  timestamp: Date;
};

type TrendSeries = {
  key: string;
  label: string;
  color: string;
};

export function TrendChart({
  data,
  series,
  className,
  dateKey,
  minHeightClass,
}: {
  data: TrendDatum[];
  series: TrendSeries[];
  className?: string;
  dateKey?: string;
  minHeightClass?: string;
}) {
  const prepared = useMemo<PreparedTrendPoint[]>(() => {
    return data
      .map((point) => {
        const rawDate = point[dateKey ?? "start"] ?? point.date ?? point.start;
        if (typeof rawDate !== "string") {
          return null;
        }

        return {
          ...point,
          timestamp: parseISO(rawDate),
        };
      })
      .filter((point): point is PreparedTrendPoint => Boolean(point));
  }, [data, dateKey]);

  if (!prepared.length || !series.length) {
    return <div className={cn("h-72 rounded-2xl bg-white/5", className)} />;
  }

  return (
    <div className={cn("space-y-4", className)}>
      <div className="flex flex-wrap items-center gap-4">
        {series.map((item) => (
          <div key={item.key} className="flex items-center gap-2 text-xs text-white/68 sm:text-sm">
            <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: item.color }} />
            <span>{item.label}</span>
          </div>
        ))}
      </div>
      <TrendChartCanvas data={prepared} series={series} minHeightClass={minHeightClass} />
    </div>
  );
}

function TrendChartCanvas({
  data,
  series,
  minHeightClass,
}: {
  data: PreparedTrendPoint[];
  series: TrendSeries[];
  minHeightClass?: string;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const tooltipRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(920);

  useEffect(() => {
    const node = containerRef.current;
    if (!node) return;

    const observer = new ResizeObserver((entries) => {
      const nextWidth = entries[0]?.contentRect.width;
      if (nextWidth) {
        setWidth(nextWidth);
      }
    });

    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const svgNode = svgRef.current;
    const tooltipNode = tooltipRef.current;

    if (!svgNode || !tooltipNode || data.length < 2) {
      return;
    }

    const svg = select(svgNode);
    svg.selectAll("*").remove();

    const chartWidth = Math.max(width, 320);
    const isCompact = chartWidth < 560;
    const chartHeight = isCompact ? 260 : 320;
    const margin = {
      top: 16,
      right: 18,
      bottom: isCompact ? 28 : 32,
      left: isCompact ? 36 : 46,
    };
    const plotWidth = chartWidth - margin.left - margin.right;
    const plotHeight = chartHeight - margin.top - margin.bottom;
    const plotBottom = chartHeight - margin.bottom;
    const plotTop = margin.top;

    const x = scaleTime<number, number>()
      .domain([data[0].timestamp, data[data.length - 1].timestamp])
      .range([margin.left, chartWidth - margin.right]);

    const allValues = data.flatMap((point) =>
      series.map((item) => Number(point[item.key])).filter((value) => Number.isFinite(value)),
    );
    const minValue = Math.min(...allValues);
    const maxValue = Math.max(...allValues);
    const valueSpan = maxValue - minValue || Math.max(Math.abs(maxValue), 1);

    const y = scaleLinear()
      .domain([minValue - valueSpan * 0.12, maxValue + valueSpan * 0.12])
      .range([plotBottom, plotTop]);

    svg.attr("viewBox", `0 0 ${chartWidth} ${chartHeight}`).attr("class", "h-auto w-full overflow-visible");

    svg
      .append("g")
      .attr("transform", `translate(${margin.left},0)`)
      .call(axisLeft(y).ticks(isCompact ? 4 : 5))
      .call((group) => {
        group.select(".domain").remove();
        group.selectAll(".tick line").attr("stroke", "rgba(255,255,255,0.08)").attr("x2", plotWidth);
        group.selectAll(".tick text").attr("fill", "rgba(255,255,255,0.45)").attr("font-size", isCompact ? 10 : 11);
      });

    svg
      .append("g")
      .attr("transform", `translate(0,${plotBottom})`)
      .call(
        axisBottom(x)
          .ticks(Math.max(isCompact ? 3 : 4, Math.floor(plotWidth / (isCompact ? 170 : 140))))
          .tickFormat((value) => format(new Date(value as number), "d MMM")),
      )
      .call((group) => {
        group.select(".domain").attr("stroke", "rgba(255,255,255,0.12)");
        group.selectAll(".tick line").attr("stroke", "rgba(255,255,255,0.08)");
        group.selectAll(".tick text").attr("fill", "rgba(255,255,255,0.45)").attr("font-size", isCompact ? 10 : 11);
      });

    const lineBuilder = (key: string) =>
      d3Line<PreparedTrendPoint>()
        .x((point) => x(point.timestamp))
        .y((point) => y(Number(point[key] ?? 0)))
        .curve(curveBasis);

    series.forEach((item) => {
      svg
        .append("path")
        .datum(data)
        .attr("fill", "none")
        .attr("stroke", item.color)
        .attr("stroke-width", 2.4)
        .attr("stroke-linecap", "round")
        .attr("stroke-linejoin", "round")
        .attr("d", lineBuilder(item.key));
    });

    const hoverLine = svg
      .append("line")
      .attr("y1", plotTop)
      .attr("y2", plotBottom)
      .attr("stroke", "rgba(255,255,255,0.38)")
      .attr("stroke-dasharray", "4 4")
      .style("display", "none");

    const hoverDots = new Map<string, ReturnType<typeof svg.append>>();
    series.forEach((item) => {
      hoverDots.set(
        item.key,
        svg
          .append("circle")
          .attr("r", 4)
          .attr("fill", item.color)
          .attr("stroke", "#06111f")
          .attr("stroke-width", 2)
          .style("display", "none"),
      );
    });

    const tooltip = select(tooltipNode);
    const bisect = bisector<PreparedTrendPoint, number>((point) => point.timestamp.getTime()).center;

    function hideHover() {
      hoverLine.style("display", "none");
      hoverDots.forEach((dot) => dot.style("display", "none"));
      tooltip.style("display", "none");
    }

    function showHover(clientX: number, clientY: number) {
      const index = bisect(data, x.invert(clientX).getTime());
      const point = data[index];
      if (!point) return;

      const xPos = x(point.timestamp);
      hoverLine.attr("x1", xPos).attr("x2", xPos).style("display", null);

      hoverDots.forEach((dot, key) => {
        dot.attr("cx", xPos).attr("cy", y(Number(point[key] ?? 0))).style("display", null);
      });

      const rows = series
        .map(
          (item) =>
            `<div class="flex justify-between gap-4"><span style="color:${item.color}">${item.label}</span><span>${formatValue(
              point[item.key],
            )}</span></div>`,
        )
        .join("");

      const groupLabel = typeof point.group === "string" ? point.group : "";

      tooltip
        .style("display", "block")
        .style("left", `${Math.min(xPos + 16, chartWidth - 210)}px`)
        .style("top", `${Math.max(12, clientY - 140)}px`)
        .html(`
          <div class="mb-2 text-[11px] uppercase tracking-[0.24em] text-white/45">${format(point.timestamp, "EEE d MMM yyyy")}</div>
          ${groupLabel ? `<div class="mb-2 text-sm font-semibold text-white/85">${groupLabel}</div>` : ""}
          <div class="grid gap-1 text-xs text-white/80">${rows}</div>
        `);
    }

    svg
      .append("rect")
      .attr("x", margin.left)
      .attr("y", plotTop)
      .attr("width", plotWidth)
      .attr("height", plotHeight)
      .attr("fill", "transparent")
      .on("pointerleave", hideHover)
      .on("pointermove", (event) => {
        const [clientX, clientY] = pointer(event);
        showHover(clientX, clientY);
      });
  }, [data, series, width]);

  return (
    <div
      ref={containerRef}
      className={cn("relative rounded-[28px] border border-white/10 bg-[#07111d] p-3", minHeightClass)}
    >
      <svg ref={svgRef} />
      <div
        ref={tooltipRef}
        className="pointer-events-none absolute hidden w-48 rounded-2xl border border-white/10 bg-slate-950/94 p-3 shadow-lg"
      />
    </div>
  );
}

function formatValue(value: number | string | undefined) {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) {
    return "--";
  }

  if (Math.abs(numeric) >= 100 || Number.isInteger(numeric)) {
    return String(Math.round(numeric));
  }

  return numeric.toFixed(2);
}
