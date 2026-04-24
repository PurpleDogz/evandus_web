"use client";

import {
  axisBottom,
  axisLeft,
} from "d3-axis";
import { bisector } from "d3-array";
import { curveMonotoneX, line as d3Line } from "d3-shape";
import { pointer, select, type Selection } from "d3-selection";
import { scaleLinear, scaleTime } from "d3-scale";
import { differenceInSeconds, format, parseISO } from "date-fns";
import { useEffect, useMemo, useRef, useState } from "react";

import { cn, formatDistance, formatDuration, formatNumber } from "@/lib/utils";

type StreamRecord = {
  time: string;
  power?: number;
  heartrate?: number;
  cadence?: number;
  speed?: number;
  distance?: number;
  altitude?: number;
  elevation?: number;
};

type PreparedPoint = {
  timestamp: Date;
  elapsedSeconds: number;
  power: number | null;
  power30: number | null;
  heartrate: number | null;
  cadence: number | null;
  speed: number | null;
  distance: number | null;
  elevation: number | null;
};

type TrackDefinition = {
  key: keyof Pick<PreparedPoint, "power" | "power30" | "heartrate" | "cadence" | "speed" | "elevation">;
  label: string;
  color: string;
  formatter: (value: number) => string;
  axisLabel?: (value: number) => string;
};

export function ActivityTimeseriesChart({
  streams,
  activityType,
}: {
  streams: StreamRecord[];
  activityType: string;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const tooltipRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(880);
  const [zoomDomain, setZoomDomain] = useState<[number, number] | null>(null);

  const prepared = useMemo(() => prepareStream(streams), [streams]);
  const tracks = useMemo(
    () =>
      getTrackDefinitions(activityType).filter((track) =>
        prepared.some((point) => trackValue(track, point) != null),
      ),
    [activityType, prepared],
  );
  const fullDomain = useMemo(
    () =>
      prepared.length > 1
        ? ([prepared[0].timestamp.getTime(), prepared[prepared.length - 1].timestamp.getTime()] as [number, number])
        : null,
    [prepared],
  );
  const activeDomain = zoomDomain ?? fullDomain;
  const visiblePoints = useMemo(
    () =>
      activeDomain == null
        ? []
        : prepared.filter((point) => {
            const value = point.timestamp.getTime();
            return value >= activeDomain[0] && value <= activeDomain[1];
          }),
    [activeDomain, prepared],
  );
  const summary = useMemo(() => buildSummary(visiblePoints, tracks), [tracks, visiblePoints]);
  const zoomed =
    zoomDomain != null &&
    fullDomain != null &&
    (zoomDomain[0] !== fullDomain[0] || zoomDomain[1] !== fullDomain[1]);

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

    if (!svgNode || !tooltipNode || tracks.length === 0 || visiblePoints.length < 2 || activeDomain == null) {
      return;
    }

    const svg = select(svgNode);
    svg.selectAll("*").remove();

    const margin = { top: 18, right: 20, bottom: 34, left: 56 };
    const trackHeight = 104;
    const trackGap = 18;
    const chartHeight =
      margin.top + margin.bottom + tracks.length * trackHeight + Math.max(0, tracks.length - 1) * trackGap;
    const chartWidth = Math.max(width, 320);
    const plotWidth = chartWidth - margin.left - margin.right;
    const plotTop = margin.top;
    const plotBottom = chartHeight - margin.bottom;
    const bisect = bisector<PreparedPoint, number>((point) => point.timestamp.getTime()).center;

    svg.attr("viewBox", `0 0 ${chartWidth} ${chartHeight}`).attr("class", "h-auto w-full overflow-visible");

    const x = scaleTime<number, number>()
      .domain([new Date(activeDomain[0]), new Date(activeDomain[1])])
      .range([margin.left, chartWidth - margin.right]);

    const hoverLine = svg
      .append("line")
      .attr("y1", plotTop)
      .attr("y2", plotBottom)
      .attr("stroke", "rgba(255,255,255,0.35)")
      .attr("stroke-dasharray", "4 4")
      .style("display", "none");

    const selectionRect = svg
      .append("rect")
      .attr("y", plotTop)
      .attr("height", plotBottom - plotTop)
      .attr("fill", "rgba(125,211,252,0.18)")
      .attr("stroke", "rgba(125,211,252,0.65)")
      .style("display", "none");

    const pointsByTrack = new Map<string, Selection<SVGCircleElement, unknown, null, undefined>>();
    const trackFormats = new Map<string, (value: number) => string>();

    tracks.forEach((track, index) => {
      const values = visiblePoints
        .map((point) => trackValue(track, point))
        .filter((value): value is number => value != null && Number.isFinite(value));

      if (!values.length) return;

      let minValue = Math.min(...values);
      let maxValue = Math.max(...values);

      if (minValue === maxValue) {
        minValue -= 1;
        maxValue += 1;
      }

      const pad = (maxValue - minValue) * 0.08 || maxValue * 0.08 || 1;
      const yTop = margin.top + index * (trackHeight + trackGap);
      const yBottom = yTop + trackHeight - 18;
      const y = scaleLinear()
        .domain([minValue - pad, maxValue + pad])
        .range([yBottom, yTop + 10]);

      const group = svg.append("g");

      group
        .append("rect")
        .attr("x", margin.left)
        .attr("y", yTop)
        .attr("width", plotWidth)
        .attr("height", trackHeight)
        .attr("rx", 18)
        .attr("fill", "rgba(255,255,255,0.02)")
        .attr("stroke", "rgba(255,255,255,0.06)");

      group
        .append("text")
        .attr("x", margin.left + 14)
        .attr("y", yTop + 20)
        .attr("fill", "rgba(255,255,255,0.8)")
        .attr("font-size", 12)
        .attr("font-weight", 600)
        .text(track.label);

      const axis = axisLeft(y)
        .ticks(3)
        .tickSize(-plotWidth)
        .tickFormat((value) =>
          track.axisLabel ? track.axisLabel(Number(value)) : formatNumber(Number(value)),
        );

      group
        .append("g")
        .attr("transform", `translate(${margin.left},0)`)
        .call(axis)
        .call((axisGroup) => {
          axisGroup.select(".domain").remove();
          axisGroup.selectAll(".tick line").attr("stroke", "rgba(255,255,255,0.08)");
          axisGroup.selectAll(".tick text").attr("fill", "rgba(255,255,255,0.45)").attr("font-size", 11);
        });

      const series = visiblePoints.filter((point) => trackValue(track, point) != null);

      group
        .append("path")
        .datum(series)
        .attr("fill", "none")
        .attr("stroke", track.color)
        .attr("stroke-width", 2)
        .attr("stroke-linecap", "round")
        .attr("stroke-linejoin", "round")
        .attr(
          "d",
          d3Line<PreparedPoint>()
            .x((point) => x(point.timestamp))
            .y((point) => y(trackValue(track, point) ?? 0))
            .curve(curveMonotoneX),
        );

      pointsByTrack.set(
        track.key,
        group
          .append("circle")
          .attr("r", 4)
          .attr("fill", track.color)
          .attr("stroke", "#06111f")
          .attr("stroke-width", 2)
          .style("display", "none"),
      );
      trackFormats.set(track.key, track.formatter);
    });

    svg
      .append("g")
      .attr("transform", `translate(0,${chartHeight - margin.bottom + 6})`)
      .call(
        axisBottom(x)
          .ticks(Math.max(4, Math.floor(plotWidth / 120)))
          .tickFormat((value) => format(new Date(value as number), "h:mm a")),
      )
      .call((axisGroup) => {
        axisGroup.select(".domain").attr("stroke", "rgba(255,255,255,0.12)");
        axisGroup.selectAll(".tick line").attr("stroke", "rgba(255,255,255,0.1)");
        axisGroup.selectAll(".tick text").attr("fill", "rgba(255,255,255,0.55)").attr("font-size", 11);
      });

    let dragStartX: number | null = null;

    const overlay = svg
      .append("rect")
      .attr("x", margin.left)
      .attr("y", plotTop)
      .attr("width", plotWidth)
      .attr("height", plotBottom - plotTop)
      .attr("fill", "transparent")
      .style("cursor", "crosshair");

    const tooltip = select(tooltipNode);

    function hideHover() {
      hoverLine.style("display", "none");
      pointsByTrack.forEach((circle) => circle.style("display", "none"));
      tooltip.style("display", "none");
    }

    function showHover(clientX: number, clientY: number) {
      const index = bisect(visiblePoints, x.invert(clientX).getTime());
      const point = visiblePoints[index];
      if (!point) return;

      const xPos = x(point.timestamp);
      hoverLine.attr("x1", xPos).attr("x2", xPos).style("display", null);

      let tooltipRows = `<div class="mb-2 text-[11px] uppercase tracking-[0.24em] text-white/45">${format(point.timestamp, "EEE d MMM · h:mm:ss a")}</div>`;
      tooltipRows += `<div class="grid gap-1 text-xs text-white/80">`;
      tooltipRows += `<div class="flex justify-between gap-4"><span>Distance</span><span>${formatDistance(point.distance)}</span></div>`;

      tracks.forEach((track) => {
        const value = trackValue(track, point);
        const marker = pointsByTrack.get(track.key);
        if (value == null || marker == null) {
          if (marker) marker.style("display", "none");
          return;
        }

        const yTop = margin.top + tracks.findIndex((item) => item.key === track.key) * (trackHeight + trackGap);
        const values = visiblePoints
          .map((candidate) => trackValue(track, candidate))
          .filter((candidate): candidate is number => candidate != null && Number.isFinite(candidate));
        let minValue = Math.min(...values);
        let maxValue = Math.max(...values);
        if (minValue === maxValue) {
          minValue -= 1;
          maxValue += 1;
        }
        const pad = (maxValue - minValue) * 0.08 || maxValue * 0.08 || 1;
        const y = scaleLinear()
          .domain([minValue - pad, maxValue + pad])
          .range([yTop + trackHeight - 18, yTop + 10]);

        marker.attr("cx", xPos).attr("cy", y(value)).style("display", null);
        tooltipRows += `<div class="flex justify-between gap-4"><span style="color:${track.color}">${track.label}</span><span>${trackFormats.get(track.key)?.(value) ?? value}</span></div>`;
      });

      tooltipRows += `</div>`;

      tooltip
        .style("display", "block")
        .style("left", `${Math.min(clientX + 18, chartWidth - 200)}px`)
        .style("top", `${Math.max(12, clientY - 120)}px`)
        .html(tooltipRows);
    }

    overlay
      .on("pointerleave", () => {
        if (dragStartX == null) {
          hideHover();
        }
      })
      .on("pointermove", (event) => {
        const [xPos, yPos] = pointer(event);

        if (dragStartX != null) {
          const left = Math.max(margin.left, Math.min(dragStartX, xPos));
          const right = Math.min(chartWidth - margin.right, Math.max(dragStartX, xPos));
          selectionRect.attr("x", left).attr("width", right - left).style("display", null);
          hideHover();
          return;
        }

        showHover(xPos, yPos);
      })
      .on("pointerdown", (event) => {
        const [xPos] = pointer(event);
        dragStartX = xPos;
        selectionRect.attr("x", xPos).attr("width", 0).style("display", null);
      })
      .on("pointerup", (event) => {
        if (dragStartX == null) return;

        const [xPos] = pointer(event);
        const left = Math.max(margin.left, Math.min(dragStartX, xPos));
        const right = Math.min(chartWidth - margin.right, Math.max(dragStartX, xPos));

        selectionRect.style("display", "none");
        dragStartX = null;

        if (Math.abs(right - left) < 12) {
          showHover(xPos, 16);
          return;
        }

        setZoomDomain([x.invert(left).getTime(), x.invert(right).getTime()]);
      })
      .on("dblclick", () => {
        setZoomDomain(null);
      });
  }, [activeDomain, prepared, tracks, visiblePoints, width]);

  if (!prepared.length) {
    return <div className="rounded-3xl border border-white/10 bg-white/4 p-6 text-sm text-white/55">No stream data is available for this activity.</div>;
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
        <div className="space-y-1">
          <p className="text-xs uppercase tracking-[0.28em] text-white/40">Visible window</p>
          <p className="text-lg font-semibold text-white">{summary.label}</p>
          <p className="text-sm text-white/58">
            Hover for point values. Drag across the chart to zoom into a segment.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setZoomDomain(null)}
          disabled={!zoomed}
          className={cn(
            "rounded-full border px-4 py-2 text-sm transition",
            zoomed
              ? "border-cyan-300/35 bg-cyan-300/12 text-cyan-100 hover:bg-cyan-300/18"
              : "border-white/10 text-white/35",
          )}
        >
          Reset zoom
        </button>
      </div>

      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
        <SummaryCard label="Duration" value={formatDuration(summary.duration)} />
        <SummaryCard label="Distance" value={formatDistance(summary.distance)} />
        {summary.metrics.slice(0, 2).map((metric) => (
          <SummaryCard key={metric.label} label={metric.label} value={metric.value} accent={metric.color} />
        ))}
      </div>

      <div className="flex flex-wrap gap-2">
        {tracks.map((track) => (
          <span
            key={track.key}
            className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/4 px-3 py-1.5 text-xs text-white/68"
          >
            <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: track.color }} />
            <span>{track.label}</span>
          </span>
        ))}
      </div>

      <div ref={containerRef} className="relative rounded-[28px] border border-white/10 bg-[#07111d] p-3">
        <svg ref={svgRef} />
        <div
          ref={tooltipRef}
          className="pointer-events-none absolute hidden w-48 rounded-2xl border border-white/10 bg-slate-950/94 p-3 shadow-lg"
        />
      </div>
    </div>
  );
}

function SummaryCard({
  label,
  value,
  accent,
}: {
  label: string;
  value: string;
  accent?: string;
}) {
  return (
    <div className="rounded-2xl border border-white/8 bg-white/4 p-4">
      <p className="text-xs uppercase tracking-[0.24em] text-white/40">{label}</p>
      <p className="mt-2 text-lg font-semibold" style={accent ? { color: accent } : undefined}>
        {value}
      </p>
    </div>
  );
}

function prepareStream(streams: StreamRecord[]) {
  if (!streams.length) return [];

  const first = parseISO(streams[0].time);
  const powerWindow: number[] = [];

  return streams.map<PreparedPoint>((row) => {
    const timestamp = parseISO(row.time);
    if (row.power != null && Number.isFinite(row.power)) {
      powerWindow.push(row.power);
      if (powerWindow.length > 30) powerWindow.shift();
    }

    return {
      timestamp,
      elapsedSeconds: differenceInSeconds(timestamp, first),
      power: row.power ?? null,
      power30: powerWindow.length ? powerWindow.reduce((sum, value) => sum + value, 0) / powerWindow.length : null,
      heartrate: row.heartrate ?? null,
      cadence: row.cadence ?? null,
      speed: row.speed ?? null,
      distance: row.distance ?? null,
      elevation: row.altitude ?? row.elevation ?? null,
    };
  });
}

function getTrackDefinitions(activityType: string): TrackDefinition[] {
  const isRun = /run|walk/i.test(activityType);

  return [
    {
      key: "speed",
      label: isRun ? "Pace" : "Speed",
      color: "#38bdf8",
      formatter: (value) => (isRun ? formatPace(value) : `${value.toFixed(1)} kph`),
      axisLabel: (value) => (isRun ? formatPace(value) : `${value.toFixed(0)}`),
    },
    { key: "power", label: "Power", color: "#c084fc", formatter: (value) => `${Math.round(value)} W` },
    { key: "power30", label: "30s Power", color: "#f59e0b", formatter: (value) => `${Math.round(value)} W` },
    { key: "heartrate", label: "Heart rate", color: "#fb7185", formatter: (value) => `${Math.round(value)} bpm` },
    { key: "cadence", label: "Cadence", color: "#86efac", formatter: (value) => `${Math.round(value)} rpm` },
    {
      key: "elevation",
      label: "Elevation",
      color: "#f97316",
      formatter: (value) => `${Math.round(value)} m`,
      axisLabel: (value) => `${Math.round(value)}`,
    },
  ];
}

function trackValue(track: TrackDefinition, point: PreparedPoint) {
  if (track.key === "speed" && /pace/i.test(track.label)) {
    return point.speed && point.speed > 0 ? 60 / point.speed : null;
  }

  return point[track.key];
}

function buildSummary(points: PreparedPoint[], tracks: TrackDefinition[]) {
  if (!points.length) {
    return { label: "No visible data", duration: 0, distance: 0, metrics: [] as Array<{ label: string; value: string; color: string }> };
  }

  const start = points[0].timestamp;
  const end = points[points.length - 1].timestamp;
  const duration = Math.max(0, differenceInSeconds(end, start));
  const distance = Math.max(0, (points[points.length - 1].distance ?? 0) - (points[0].distance ?? 0));
  const metrics = tracks
    .map((track) => {
      const values = points
        .map((point) => trackValue(track, point))
        .filter((value): value is number => value != null && Number.isFinite(value));

      if (!values.length) return null;

      const average = values.reduce((sum, value) => sum + value, 0) / values.length;

      return {
        label: track.label.startsWith("30s") ? track.label : `Avg ${track.label}`,
        value: track.formatter(average),
        color: track.color,
      };
    })
    .filter((metric): metric is { label: string; value: string; color: string } => metric != null);

  return {
    label: `${format(start, "EEE d MMM, h:mm a")} - ${format(end, "h:mm a")}`,
    duration,
    distance,
    metrics,
  };
}

function formatPace(speedKph: number) {
  if (!speedKph || !Number.isFinite(speedKph) || speedKph <= 0) return "--";
  const totalMinutes = 60 / speedKph;
  const minutes = Math.floor(totalMinutes);
  const seconds = Math.round((totalMinutes - minutes) * 60);
  return `${minutes}:${String(seconds).padStart(2, "0")} /km`;
}
