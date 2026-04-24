"use client";

import {
  axisBottom,
  axisLeft,
  line as d3Line,
  pointer,
  scaleLinear,
  select,
} from "d3";
import { useEffect, useId, useRef, useState } from "react";

import type { ZwoPreview, ZwoSegment } from "@/lib/zwo";
import { cn, formatDuration } from "@/lib/utils";

export function WorkoutZwoPreview({
  preview,
  ftp,
  className,
}: {
  preview: ZwoPreview;
  ftp: number;
  className?: string;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const tooltipRef = useRef<HTMLDivElement>(null);
  const gradientId = useId().replace(/:/g, "");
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
    if (!svgNode || !tooltipNode || !preview.segments.length) {
      return;
    }

    const svg = select(svgNode);
    const tooltip = select(tooltipNode);
    svg.selectAll("*").remove();

    const chartWidth = Math.max(width, 320);
    const isCompact = chartWidth < 560;
    const chartHeight = isCompact ? 220 : 250;
    const margin = {
      top: 12,
      right: isCompact ? 14 : 18,
      bottom: isCompact ? 30 : 34,
      left: isCompact ? 42 : 56,
    };
    const plotHeight = chartHeight - margin.top - margin.bottom;
    const maxPct = Math.max(1.25, Math.ceil(preview.maxPct * 10) / 10);
    const yTicks = [0.5, 0.75, 1, 1.25].filter((tick) => tick <= maxPct + 0.05);

    const x = scaleLinear().domain([0, preview.totalSeconds]).range([margin.left, chartWidth - margin.right]);
    const y = scaleLinear().domain([0, maxPct]).range([chartHeight - margin.bottom, margin.top]);

    svg.attr("viewBox", `0 0 ${chartWidth} ${chartHeight}`).attr("class", "h-auto w-full overflow-visible");

    const defs = svg.append("defs");
    const gradient = defs
      .append("linearGradient")
      .attr("id", gradientId)
      .attr("x1", "0")
      .attr("y1", "0")
      .attr("x2", "0")
      .attr("y2", "1");

    gradient.append("stop").attr("offset", "0%").attr("stop-color", "rgba(56,189,248,0.35)");
    gradient.append("stop").attr("offset", "100%").attr("stop-color", "rgba(56,189,248,0.04)");

    yTicks.forEach((tick) => {
      const yPos = y(tick);
      svg
        .append("line")
        .attr("x1", margin.left)
        .attr("x2", chartWidth - margin.right)
        .attr("y1", yPos)
        .attr("y2", yPos)
        .attr("stroke", "rgba(255,255,255,0.08)");

      svg
        .append("text")
        .attr("x", margin.left - 10)
        .attr("y", yPos + 4)
        .attr("fill", "rgba(255,255,255,0.45)")
        .attr("font-size", isCompact ? 10 : 11)
        .attr("text-anchor", "end")
        .text(`${Math.round(tick * 100)}%`);

      if (!isCompact) {
        svg
          .append("text")
          .attr("x", chartWidth - margin.right + 8)
          .attr("y", yPos + 4)
          .attr("fill", "rgba(255,255,255,0.4)")
          .attr("font-size", 11)
          .text(`${Math.round(tick * ftp)}W`);
      }
    });

    svg
      .append("g")
      .attr("transform", `translate(${margin.left},0)`)
      .call(axisLeft(y).tickValues(yTicks).tickFormat(() => ""))
      .call((group) => {
        group.select(".domain").remove();
        group.selectAll(".tick line").remove();
      });

    svg
      .append("g")
      .attr("transform", `translate(0,${chartHeight - margin.bottom})`)
      .call(
        axisBottom(x)
          .ticks(isCompact ? 3 : 4)
          .tickFormat((value) => formatDuration(Number(value))),
      )
      .call((group) => {
        group.select(".domain").attr("stroke", "rgba(255,255,255,0.12)");
        group.selectAll(".tick line").attr("stroke", "rgba(255,255,255,0.08)");
        group.selectAll(".tick text").attr("fill", "rgba(255,255,255,0.45)").attr("font-size", isCompact ? 10 : 11);
      });

    const linePoints = buildStepPoints(preview.segments);
    const areaPath = buildAreaPath(linePoints, x, y, chartHeight - margin.bottom);
    const linePath = d3Line<(typeof linePoints)[number]>()
      .x((point) => x(point.time))
      .y((point) => y(point.pct))(linePoints);

    svg.append("path").attr("d", areaPath).attr("fill", `url(#${gradientId})`);
    svg
      .append("path")
      .attr("d", linePath ?? "")
      .attr("fill", "none")
      .attr("stroke", "#38bdf8")
      .attr("stroke-width", 3)
      .attr("stroke-linejoin", "round")
      .attr("stroke-linecap", "round");

    const focusStart = svg
      .append("line")
      .attr("y1", margin.top)
      .attr("y2", chartHeight - margin.bottom)
      .attr("stroke", "rgba(255,255,255,0.3)")
      .attr("stroke-dasharray", "4 4")
      .style("display", "none");

    const focusEnd = svg
      .append("line")
      .attr("y1", margin.top)
      .attr("y2", chartHeight - margin.bottom)
      .attr("stroke", "rgba(255,255,255,0.22)")
      .attr("stroke-dasharray", "4 4")
      .style("display", "none");

    const highlight = svg
      .append("rect")
      .attr("y", margin.top)
      .attr("height", plotHeight)
      .attr("rx", 8)
      .attr("fill", "rgba(56,189,248,0.08)")
      .attr("stroke", "rgba(125,211,252,0.5)")
      .style("display", "none");

    const hoverZone = svg.append("g");

    const showSegment = (segment: ZwoSegment, clientX: number, clientY: number) => {
      const x1 = x(segment.startSeconds);
      const x2 = x(segment.startSeconds + segment.durationSeconds);

      highlight.attr("x", x1).attr("width", Math.max(10, x2 - x1)).style("display", null);
      focusStart.attr("x1", x1).attr("x2", x1).style("display", null);
      focusEnd.attr("x1", x2).attr("x2", x2).style("display", null);

      tooltip
        .style("display", "block")
        .style("left", `${Math.min(clientX + 16, chartWidth - 210)}px`)
        .style("top", `${Math.max(16, clientY - 24)}px`)
        .html(`
          <div class="mb-2 text-[11px] uppercase tracking-[0.24em] text-white/45">Section</div>
          <div class="mb-2 text-sm font-semibold text-white">${segment.kind === "ramp" ? "Ramp" : "Steady state"}</div>
          <div class="grid gap-1 text-xs text-white/80">
            <div class="flex justify-between gap-4"><span class="text-white/55">Power</span><span>${formatPowerLabel(segment, ftp)}</span></div>
            <div class="flex justify-between gap-4"><span class="text-white/55">Duration</span><span>${formatSegmentDuration(segment.durationSeconds)}</span></div>
          </div>
        `);
    };

    const hideSegment = () => {
      highlight.style("display", "none");
      focusStart.style("display", "none");
      focusEnd.style("display", "none");
      tooltip.style("display", "none");
    };

    hoverZone
      .selectAll("rect")
      .data(preview.segments)
      .join("rect")
      .attr("x", (segment) => x(segment.startSeconds))
      .attr("y", margin.top)
      .attr("width", (segment) => Math.max(10, x(segment.startSeconds + segment.durationSeconds) - x(segment.startSeconds)))
      .attr("height", plotHeight)
      .attr("fill", "rgba(255,255,255,0.001)")
      .on("pointerleave", hideSegment)
      .on("pointermove", (event, segment) => {
        const [localX, localY] = pointer(event, svgNode);
        showSegment(segment, localX, localY);
      });
  }, [ftp, gradientId, preview, width]);

  return (
    <div ref={containerRef} className={cn("relative rounded-[28px] border border-white/10 bg-[#07111d] p-3", className)}>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs text-white/68 sm:text-sm">
          <span className="h-2.5 w-2.5 rounded-sm bg-sky-400/75" />
          <span>Workout profile</span>
        </div>
        <p className="text-xs text-white/45 sm:text-sm">Relative to FTP {ftp} W</p>
      </div>
      <svg ref={svgRef} />
      <div
        ref={tooltipRef}
        className="pointer-events-none absolute hidden w-48 rounded-2xl border border-white/10 bg-slate-950/94 p-3 shadow-lg"
      />
    </div>
  );
}

function buildStepPoints(segments: ZwoSegment[]) {
  const points: Array<{ time: number; pct: number }> = [{ time: 0, pct: segments[0]?.startPct ?? 0 }];

  segments.forEach((segment, index) => {
    const startTime = segment.startSeconds;
    const endTime = segment.startSeconds + segment.durationSeconds;

    if (index > 0) {
      points.push({ time: startTime, pct: segment.startPct });
    }

    points.push({ time: endTime, pct: segment.endPct });
  });

  return points;
}

function buildAreaPath(
  points: Array<{ time: number; pct: number }>,
  x: (value: number) => number,
  y: (value: number) => number,
  baselineY: number,
) {
  if (!points.length) {
    return "";
  }

  const parts = [`M ${x(points[0].time)} ${baselineY}`, `L ${x(points[0].time)} ${y(points[0].pct)}`];
  for (let index = 1; index < points.length; index += 1) {
    const point = points[index];
    parts.push(`L ${x(point.time)} ${y(point.pct)}`);
  }
  parts.push(`L ${x(points.at(-1)?.time ?? 0)} ${baselineY}`, "Z");
  return parts.join(" ");
}

function formatPowerLabel(segment: ZwoSegment, ftp: number) {
  const startWatts = Math.round(segment.startPct * ftp);
  const endWatts = Math.round(segment.endPct * ftp);

  if (segment.startPct === segment.endPct) {
    return `${Math.round(segment.startPct * 100)}% / ${startWatts}W`;
  }

  return `${Math.round(segment.startPct * 100)}-${Math.round(segment.endPct * 100)}% / ${startWatts}-${endWatts}W`;
}

function formatSegmentDuration(seconds: number) {
  if (seconds < 60) {
    return `${seconds}s`;
  }

  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;
  if (remainingSeconds === 0) {
    return `${minutes}m`;
  }

  return `${minutes}m ${remainingSeconds}s`;
}
