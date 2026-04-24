"use client";

import {
  type Selection,
  axisBottom,
  axisLeft,
  axisRight,
  bisector,
  curveBasis,
  line as d3Line,
  pointer,
  scaleBand,
  scaleLinear,
  scaleTime,
  select,
} from "d3";
import { format, parseISO } from "date-fns";
import { useEffect, useMemo, useRef, useState } from "react";

import type { PmcPoint } from "@/lib/api/analytics";
import { cn } from "@/lib/utils";

type PreparedPmcPoint = PmcPoint & {
  timestamp: Date;
};

const series = [
  { key: "CTL", label: "CTL", color: "#8e5ea2" },
  { key: "ATL", label: "ATL", color: "rgba(255,255,255,0.28)" },
  { key: "TSB", label: "TSB", color: "#34d399" },
] as const;

export function PmcChart({
  data,
  className,
  showLoadBars = true,
}: {
  data: PmcPoint[];
  className?: string;
  showLoadBars?: boolean;
}) {
  const prepared = useMemo<PreparedPmcPoint[]>(
    () => data.map((point) => ({ ...point, timestamp: parseISO(point.date) })),
    [data],
  );

  if (!prepared.length) {
    return <div className={cn("h-72 rounded-2xl bg-white/5", className)} />;
  }

  const latest = prepared.at(-1);
  const firstCtl = prepared.find((point) => point.CTL > 0)?.CTL ?? 0;
  const ctlChangePct = firstCtl > 0 && latest ? Math.round(((latest.CTL - firstCtl) / firstCtl) * 100) : 0;

  return (
    <div className={cn("space-y-4", className)}>
      <div className="flex flex-wrap items-center gap-4">
        {series.map((item) => (
          <div key={item.key} className="flex items-center gap-2 text-xs sm:text-sm text-white/68">
            <span
              className="h-2.5 w-2.5 rounded-full"
              style={{ backgroundColor: item.key === "TSB" ? "#34d399" : item.color }}
            />
            <span>{item.label}</span>
          </div>
        ))}
        {showLoadBars ? (
          <div className="flex items-center gap-2 text-xs sm:text-sm text-white/68">
            <span className="h-2.5 w-2.5 rounded-sm bg-sky-400/70" />
            <span>Daily load</span>
          </div>
        ) : null}
      </div>

      <PmcChartCanvas data={prepared} showLoadBars={showLoadBars} />

      {latest ? (
        <div className="rounded-2xl border border-white/8 bg-white/4 p-4 text-sm text-white/65">
          Fitness: {Math.round(latest.CTL)} ({ctlChangePct > 0 ? "+" : ""}
          {ctlChangePct}%)
        </div>
      ) : null}
    </div>
  );
}

function PmcChartCanvas({
  data,
  showLoadBars,
  minHeightClass,
}: {
  data: PreparedPmcPoint[];
  showLoadBars: boolean;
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
    const chartHeight = showLoadBars ? (isCompact ? 360 : 420) : isCompact ? 260 : 320;
    const margin = {
      top: 16,
      right: showLoadBars && !isCompact ? 56 : 18,
      bottom: isCompact ? 28 : 32,
      left: isCompact ? 34 : 44,
    };
    const plotWidth = chartWidth - margin.left - margin.right;
    const plotTop = margin.top;
    const plotBottom = chartHeight - margin.bottom;
    const barsHeight = showLoadBars ? (isCompact ? 88 : 108) : 0;
    const barsTop = showLoadBars ? plotBottom - barsHeight : plotBottom;
    const linesBottom = showLoadBars ? barsTop - (isCompact ? 12 : 18) : plotBottom;

    const x = scaleTime<number, number>()
      .domain([data[0].timestamp, data[data.length - 1].timestamp])
      .range([margin.left, chartWidth - margin.right]);

    const ctlAtlMax = Math.max(...data.map((point) => Math.max(point.CTL, point.ATL)));
    const tsbMin = Math.min(-50, ...data.map((point) => point.TSB));
    const loadMax = Math.max(...data.map((point) => point.TSS), 1);

    const yFitness = scaleLinear()
      .domain([tsbMin, ctlAtlMax * 1.08 || 1])
      .range([linesBottom, plotTop]);

    const yLoad = scaleLinear().domain([0, loadMax * 1.12]).range([plotBottom, barsTop]);

    const band = scaleBand<string>()
      .domain(data.map((point) => point.date))
      .range([margin.left, chartWidth - margin.right])
      .padding(0.32);

    svg.attr("viewBox", `0 0 ${chartWidth} ${chartHeight}`).attr("class", "h-auto w-full overflow-visible");

    svg
      .append("defs")
      .append("linearGradient")
      .attr("id", `pmcTsbGradient-${showLoadBars ? "load" : "plain"}-${chartWidth}`)
      .attr("gradientUnits", "userSpaceOnUse")
      .attr("x1", margin.left)
      .attr("x2", chartWidth - margin.right)
      .selectAll("stop")
      .data(data)
      .join("stop")
      .attr("offset", (point) => `${((x(point.timestamp) - margin.left) / plotWidth) * 100}%`)
      .attr("stop-color", (point) => getTrainingZoneColor(point.TSB));

    svg
      .append("g")
      .attr("transform", `translate(${margin.left},0)`)
      .call(axisLeft(yFitness).ticks(isCompact ? 4 : 5))
      .call((group) => {
        group.select(".domain").remove();
        group.selectAll(".tick line").attr("stroke", "rgba(255,255,255,0.08)").attr("x2", plotWidth);
        group.selectAll(".tick text").attr("fill", "rgba(255,255,255,0.45)").attr("font-size", isCompact ? 10 : 11);
      });

    if (showLoadBars) {
      svg
        .append("g")
        .attr("transform", `translate(${chartWidth - margin.right},0)`)
        .call(axisRight(yLoad).ticks(isCompact ? 3 : 4))
        .call((group) => {
          group.select(".domain").remove();
          group.selectAll(".tick line").attr("stroke", "rgba(255,255,255,0.08)");
          group.selectAll(".tick text").attr("fill", "rgba(255,255,255,0.4)").attr("font-size", isCompact ? 10 : 11);
        });
    }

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

    if (showLoadBars) {
      svg
        .append("line")
        .attr("x1", margin.left)
        .attr("x2", chartWidth - margin.right)
        .attr("y1", barsTop)
        .attr("y2", barsTop)
        .attr("stroke", "rgba(255,255,255,0.1)");

      svg
        .append("g")
        .selectAll("rect")
        .data(data)
        .join("rect")
        .attr("x", (point) => band(point.date) ?? margin.left)
        .attr("y", (point) => yLoad(point.TSS))
        .attr("width", band.bandwidth())
        .attr("height", (point) => plotBottom - yLoad(point.TSS))
        .attr("rx", 4)
        .attr("fill", "#38bdf8")
        .attr("opacity", 0.38);
    }

    const lineBuilder = <K extends keyof PmcPoint>(key: K) =>
      d3Line<PreparedPmcPoint>()
        .x((point) => x(point.timestamp))
        .y((point) => yFitness(Number(point[key])))
        .curve(curveBasis);

    svg
      .append("path")
      .datum(data)
      .attr("fill", "none")
      .attr("stroke", series[0].color)
      .attr("stroke-width", 2.4)
      .attr("stroke-linecap", "round")
      .attr("stroke-linejoin", "round")
      .attr("d", lineBuilder("CTL"));

    svg
      .append("path")
      .datum(data)
      .attr("fill", "none")
      .attr("stroke", series[1].color)
      .attr("stroke-width", 2.2)
      .attr("stroke-linecap", "round")
      .attr("stroke-linejoin", "round")
      .attr("d", lineBuilder("ATL"));

    svg
      .append("path")
      .datum(data)
      .attr("fill", "none")
      .attr("stroke", `url(#pmcTsbGradient-${showLoadBars ? "load" : "plain"}-${chartWidth})`)
      .attr("stroke-width", 2.4)
      .attr("stroke-linecap", "round")
      .attr("stroke-linejoin", "round")
      .attr("d", lineBuilder("TSB"));

    const hoverLine = svg
      .append("line")
      .attr("y1", plotTop)
      .attr("y2", plotBottom)
      .attr("stroke", "rgba(255,255,255,0.38)")
      .attr("stroke-dasharray", "4 4")
      .style("display", "none");

    const hoverDots = new Map<string, Selection<SVGCircleElement, unknown, null, undefined>>();
    series.forEach((item) => {
      hoverDots.set(
        item.key,
        svg
          .append("circle")
          .attr("r", 4)
          .attr("fill", item.key === "TSB" ? "#34d399" : item.color)
          .attr("stroke", "#06111f")
          .attr("stroke-width", 2)
          .style("display", "none"),
      );
    });

    const tooltip = select(tooltipNode);
    const bisect = bisector<PreparedPmcPoint, number>((point) => point.timestamp.getTime()).center;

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

      hoverDots.get("CTL")?.attr("cx", xPos).attr("cy", yFitness(point.CTL)).style("display", null);
      hoverDots.get("ATL")?.attr("cx", xPos).attr("cy", yFitness(point.ATL)).style("display", null);
      hoverDots.get("TSB")?.attr("cx", xPos).attr("cy", yFitness(point.TSB)).style("display", null);

      const tooltipHtml = `
        <div class="mb-2 text-[11px] uppercase tracking-[0.24em] text-white/45">${format(point.timestamp, "EEE d MMM yyyy")}</div>
        <div class="mb-2 text-sm font-semibold" style="color:${getTrainingZoneColor(point.TSB)}">${getTrainingZoneLabel(point.TSB)}</div>
        <div class="grid gap-1 text-xs text-white/80">
          <div class="flex justify-between gap-4"><span style="color:${series[0].color}">CTL</span><span>${Math.round(point.CTL)}</span></div>
          <div class="flex justify-between gap-4"><span style="color:${series[1].color}">ATL</span><span>${Math.round(point.ATL)}</span></div>
          <div class="flex justify-between gap-4"><span style="color:#34d399">TSB</span><span>${point.TSB > 0 ? "+" : ""}${Math.round(point.TSB)}</span></div>
          ${
            showLoadBars
              ? `<div class="flex justify-between gap-4"><span style="color:#38bdf8">Daily load</span><span>${Math.round(point.TSS)}</span></div>`
              : ""
          }
        </div>
      `;

      tooltip
        .style("display", "block")
        .style("left", `${Math.min(xPos + 16, chartWidth - 210)}px`)
        .style("top", `${Math.max(12, clientY - 140)}px`)
        .html(tooltipHtml);
    }

    svg
      .append("rect")
      .attr("x", margin.left)
      .attr("y", plotTop)
      .attr("width", plotWidth)
      .attr("height", plotBottom - plotTop)
      .attr("fill", "transparent")
      .on("pointerleave", hideHover)
      .on("pointermove", (event) => {
        const [clientX, clientY] = pointer(event);
        showHover(clientX, clientY);
      });
  }, [data, showLoadBars, width]);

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

function getTrainingZoneLabel(value: number) {
  if (value < -30) return "High Risk";
  if (value < -10) return "Optimal";
  if (value < 5) return "Grey Zone";
  if (value < 20) return "Fresh";
  return "Transition";
}

function getTrainingZoneColor(value: number) {
  if (value < -30) return "#ef4444";
  if (value < -10) return "#a3e635";
  if (value < 5) return "#94a3b8";
  if (value < 20) return "#38bdf8";
  return "#f59e0b";
}
