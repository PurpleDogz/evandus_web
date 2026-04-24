"use client";

import {
  area as d3Area,
  curveMonotoneX,
  line as d3Line,
} from "d3-shape";
import { axisBottom, axisLeft, axisRight } from "d3-axis";
import { bisector } from "d3-array";
import { pointer, select, type Selection } from "d3-selection";
import { scaleLinear } from "d3-scale";
import { format, parseISO } from "date-fns";
import { useEffect, useMemo, useRef, useState } from "react";

import { formatNumber } from "@/lib/utils";

type StreamRecord = {
  time: string;
  power?: number;
  heartrate?: number;
};

type ParsedPoint = {
  timestamp: Date;
  elapsedSeconds: number;
  power: number | null;
  heartrate: number | null;
};

type ChartPoint = ParsedPoint & {
  power60: number | null;
  powerPct: number | null;
  hrReservePct: number | null;
  powerHrRatio: number | null;
  ratio10: number | null;
  decoupling: number | null;
  decouplingDisplay: number | null;
};

type PreparedData = {
  points: ChartPoint[];
  restingHeartRate: number | null;
  maxHeartRate: number | null;
  avgPower60: number | null;
  avgPowerPct: number | null;
  avgHeartrate: number | null;
  avgPowerHr: number | null;
  currentDecoupling: number | null;
};

export function ActivityHrDecouplingChart({
  streams,
  eftp,
  maxHeartRate,
}: {
  streams: StreamRecord[];
  eftp: number | null | undefined;
  maxHeartRate: number | null | undefined;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const tooltipRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(880);

  const prepared = useMemo(
    () => prepareDecouplingData(streams, eftp ?? null, maxHeartRate ?? null),
    [eftp, maxHeartRate, streams],
  );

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

    if (!svgNode) {
      return;
    }

    const svg = select(svgNode);
    svg.selectAll("*").remove();

    if (!tooltipNode || prepared.points.length < 2) {
      return;
    }

    const powerSeries = prepared.points.filter((point) => point.powerPct != null);
    const hrSeries = prepared.points.filter((point) => point.hrReservePct != null);
    const decouplingSeries = prepared.points.filter((point) => point.decouplingDisplay != null);

    if (!powerSeries.length || !hrSeries.length) {
      return;
    }

    const chartWidth = Math.max(width, 320);
    const chartHeight = 270;
    const margin = { top: 18, right: 58, bottom: 34, left: 54 };
    const plotWidth = chartWidth - margin.left - margin.right;
    const plotHeight = chartHeight - margin.top - margin.bottom;
    const maxElapsed = prepared.points[prepared.points.length - 1]?.elapsedSeconds ?? 0;
    const powerMax = Math.max(...powerSeries.map((point) => point.powerPct ?? 0), 100);
    const decouplingMax = Math.max(...decouplingSeries.map((point) => point.decouplingDisplay ?? 0), 0);
    const rightAxisMax = roundUp(Math.max(powerMax, decouplingMax, 100), 10);

    const x = scaleLinear().domain([0, maxElapsed]).range([margin.left, chartWidth - margin.right]);
    const yLeft = scaleLinear().domain([0, 100]).range([chartHeight - margin.bottom, margin.top]);
    const yRight = scaleLinear().domain([0, rightAxisMax]).range([chartHeight - margin.bottom, margin.top]);
    const bisect = bisector<ChartPoint, number>((point) => point.elapsedSeconds).center;

    svg.attr("viewBox", `0 0 ${chartWidth} ${chartHeight}`).attr("class", "h-auto w-full overflow-visible");

    svg
      .append("rect")
      .attr("x", margin.left)
      .attr("y", margin.top)
      .attr("width", plotWidth)
      .attr("height", plotHeight)
      .attr("rx", 20)
      .attr("fill", "rgba(255,255,255,0.02)")
      .attr("stroke", "rgba(255,255,255,0.08)");

    svg
      .append("g")
      .attr("transform", `translate(${margin.left},0)`)
      .call(
        axisLeft(yLeft)
          .ticks(6)
          .tickSize(-plotWidth)
          .tickFormat((value) => `${Math.round(Number(value))}`),
      )
      .call((axisGroup) => {
        axisGroup.select(".domain").remove();
        axisGroup.selectAll(".tick line").attr("stroke", "rgba(255,255,255,0.08)");
        axisGroup.selectAll(".tick text").attr("fill", "rgba(255,255,255,0.48)").attr("font-size", 11);
      });

    svg
      .append("g")
      .attr("transform", `translate(${chartWidth - margin.right},0)`)
      .call(
        axisRight(yRight)
          .ticks(6)
          .tickFormat((value) => `${Math.round(Number(value))}`),
      )
      .call((axisGroup) => {
        axisGroup.select(".domain").remove();
        axisGroup.selectAll(".tick line").remove();
        axisGroup.selectAll(".tick text").attr("fill", "rgba(255,255,255,0.48)").attr("font-size", 11);
      });

    svg
      .append("g")
      .attr("transform", `translate(0,${chartHeight - margin.bottom})`)
      .call(
        axisBottom(x)
          .ticks(Math.max(4, Math.floor(plotWidth / 100)))
          .tickFormat((value) => formatElapsedAxis(Number(value))),
      )
      .call((axisGroup) => {
        axisGroup.select(".domain").attr("stroke", "rgba(255,255,255,0.12)");
        axisGroup.selectAll(".tick line").attr("stroke", "rgba(255,255,255,0.1)");
        axisGroup.selectAll(".tick text").attr("fill", "rgba(255,255,255,0.55)").attr("font-size", 11);
      });

    svg
      .append("text")
      .attr("x", 16)
      .attr("y", margin.top + plotHeight / 2)
      .attr("fill", "rgba(255,255,255,0.48)")
      .attr("font-size", 12)
      .attr("text-anchor", "middle")
      .attr("transform", `rotate(-90,16,${margin.top + plotHeight / 2})`)
      .text("% HR Reserve");

    svg
      .append("text")
      .attr("x", chartWidth - 12)
      .attr("y", margin.top + plotHeight / 2)
      .attr("fill", "rgba(255,255,255,0.48)")
      .attr("font-size", 12)
      .attr("text-anchor", "middle")
      .attr("transform", `rotate(90,${chartWidth - 12},${margin.top + plotHeight / 2})`)
      .text("Decoupling % / Power %");

    if (decouplingSeries.length) {
      svg
        .append("path")
        .datum(decouplingSeries)
        .attr("fill", "rgba(125,211,252,0.16)")
        .attr("stroke", "none")
        .attr(
          "d",
          d3Area<ChartPoint>()
            .x((point) => x(point.elapsedSeconds))
            .y0(yRight(0))
            .y1((point) => yRight(point.decouplingDisplay ?? 0))
            .curve(curveMonotoneX),
        );

      svg
        .append("path")
        .datum(decouplingSeries)
        .attr("fill", "none")
        .attr("stroke", "#7dd3fc")
        .attr("stroke-width", 1.5)
        .attr(
          "d",
          d3Line<ChartPoint>()
            .x((point) => x(point.elapsedSeconds))
            .y((point) => yRight(point.decouplingDisplay ?? 0))
            .curve(curveMonotoneX),
        );
    }

    svg
      .append("path")
      .datum(powerSeries)
      .attr("fill", "none")
      .attr("stroke", "#8b5cf6")
      .attr("stroke-width", 1.6)
      .attr("stroke-linejoin", "round")
      .attr("stroke-linecap", "round")
      .attr(
        "d",
        d3Line<ChartPoint>()
          .x((point) => x(point.elapsedSeconds))
          .y((point) => yRight(point.powerPct ?? 0))
          .curve(curveMonotoneX),
      );

    svg
      .append("path")
      .datum(hrSeries)
      .attr("fill", "none")
      .attr("stroke", "#f43f5e")
      .attr("stroke-width", 1.5)
      .attr("stroke-linejoin", "round")
      .attr("stroke-linecap", "round")
      .attr(
        "d",
        d3Line<ChartPoint>()
          .x((point) => x(point.elapsedSeconds))
          .y((point) => yLeft(point.hrReservePct ?? 0))
          .curve(curveMonotoneX),
      );

    const hoverLine = svg
      .append("line")
      .attr("y1", margin.top)
      .attr("y2", chartHeight - margin.bottom)
      .attr("stroke", "rgba(255,255,255,0.32)")
      .style("display", "none");

    const powerMarker = createMarker(svg, "#8b5cf6");
    const hrMarker = createMarker(svg, "#f43f5e");
    const decouplingMarker = createMarker(svg, "#7dd3fc");
    const tooltip = select(tooltipNode);

    function hideHover() {
      hoverLine.style("display", "none");
      powerMarker.style("display", "none");
      hrMarker.style("display", "none");
      decouplingMarker.style("display", "none");
      tooltip.style("display", "none");
    }

    function showHover(clientX: number, clientY: number) {
      const boundedX = Math.max(margin.left, Math.min(chartWidth - margin.right, clientX));
      const index = bisect(prepared.points, x.invert(boundedX));
      const point = prepared.points[index];
      if (!point) return;

      const xPos = x(point.elapsedSeconds);
      hoverLine.attr("x1", xPos).attr("x2", xPos).style("display", null);

      if (point.powerPct != null) {
        powerMarker
          .attr("cx", xPos)
          .attr("cy", yRight(point.powerPct))
          .style("display", null);
      } else {
        powerMarker.style("display", "none");
      }

      if (point.hrReservePct != null) {
        hrMarker
          .attr("cx", xPos)
          .attr("cy", yLeft(point.hrReservePct))
          .style("display", null);
      } else {
        hrMarker.style("display", "none");
      }

      if (point.decouplingDisplay != null) {
        decouplingMarker
          .attr("cx", xPos)
          .attr("cy", yRight(point.decouplingDisplay))
          .style("display", null);
      } else {
        decouplingMarker.style("display", "none");
      }

      tooltip
        .style("display", "block")
        .style("left", `${Math.min(xPos + 16, chartWidth - 196)}px`)
        .style("top", `${Math.max(12, clientY - 118)}px`)
        .html(buildTooltip(point));
    }

    svg
      .append("rect")
      .attr("x", margin.left)
      .attr("y", margin.top)
      .attr("width", plotWidth)
      .attr("height", plotHeight)
      .attr("fill", "transparent")
      .style("cursor", "crosshair")
      .on("pointerleave", hideHover)
      .on("pointermove", (event) => {
        const [xPos, yPos] = pointer(event, svgNode);
        showHover(xPos, yPos);
      });
  }, [prepared, width]);

  if (!prepared.points.length) {
    return (
      <div className="rounded-3xl border border-white/10 bg-white/4 p-6 text-sm text-white/55">
        Power and heart-rate stream data are both required to render HR decoupling.
      </div>
    );
  }

  if (!prepared.points.some((point) => point.powerPct != null) || !prepared.points.some((point) => point.hrReservePct != null)) {
    return (
      <div className="rounded-3xl border border-white/10 bg-white/4 p-6 text-sm text-white/55">
        This activity is missing enough power, eFTP, or heart-rate context to calculate HR decoupling.
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
        <SummaryMetric
          label="60s Avg Power"
          value={prepared.avgPower60 == null ? "--" : `${formatNumber(prepared.avgPower60)} W`}
          detail={prepared.avgPowerPct == null ? undefined : `${Math.round(prepared.avgPowerPct)}% eFTP`}
          accent="#8b5cf6"
        />
        <SummaryMetric
          label="Heartrate"
          value={prepared.avgHeartrate == null ? "--" : `${formatNumber(prepared.avgHeartrate)} bpm`}
          accent="#f43f5e"
        />
        <SummaryMetric
          label="Power/HR"
          value={prepared.avgPowerHr == null ? "--" : prepared.avgPowerHr.toFixed(2)}
          accent="#f8fafc"
        />
        <SummaryMetric
          label="Decoupling"
          value={formatSignedPercent(prepared.currentDecoupling)}
          accent={prepared.currentDecoupling != null && prepared.currentDecoupling > 0 ? "#7dd3fc" : "#38bdf8"}
        />
      </div>

      <div ref={containerRef} className="relative rounded-[28px] border border-white/10 bg-[#07111d] p-3">
        <svg ref={svgRef} />
        <div
          ref={tooltipRef}
          className="pointer-events-none absolute hidden w-44 rounded-2xl border border-white/10 bg-slate-950/94 p-3 shadow-lg"
        />
      </div>

      <div className="flex flex-col gap-4 text-sm text-white/62 lg:flex-row lg:items-start lg:justify-between">
        <p className="max-w-3xl leading-6">
          Power is a 60s moving average shown as a percentage of eFTP. Heartrate is shown as a percentage of HR reserve.
          Decoupling is a 10-minute moving average of the power-to-HR ratio relative to the first half or first hour of
          the ride, whichever is shorter. Because the current profile API does not expose resting HR, this chart estimates
          it from the lowest 10% of the recorded HR samples.
        </p>
        <div className="grid gap-2 sm:grid-cols-2">
          <FooterStat label="Estimated resting HR" value={formatHeartRate(prepared.restingHeartRate)} />
          <FooterStat label="Max HR" value={formatHeartRate(prepared.maxHeartRate)} />
        </div>
      </div>
    </div>
  );
}

function SummaryMetric({
  label,
  value,
  detail,
  accent,
}: {
  label: string;
  value: string;
  detail?: string;
  accent: string;
}) {
  return (
    <div className="rounded-2xl border border-white/8 bg-white/4 p-4">
      <p className="text-xs uppercase tracking-[0.24em] text-white/42">{label}</p>
      <p className="mt-2 text-2xl font-semibold" style={{ color: accent }}>
        {value}
      </p>
      {detail ? <p className="mt-1 text-sm text-white/55">{detail}</p> : null}
    </div>
  );
}

function FooterStat({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-2xl border border-white/8 bg-white/4 px-4 py-3">
      <p className="text-xs uppercase tracking-[0.2em] text-white/42">{label}</p>
      <p className="mt-1 text-base font-semibold text-white">{value}</p>
    </div>
  );
}

function createMarker(svg: Selection<SVGSVGElement, unknown, null, undefined>, fill: string) {
  return svg
    .append("circle")
    .attr("r", 4)
    .attr("fill", fill)
    .attr("stroke", "#07111d")
    .attr("stroke-width", 2)
    .style("display", "none");
}

function prepareDecouplingData(
  streams: StreamRecord[],
  eftp: number | null,
  maxHeartRateInput: number | null,
): PreparedData {
  const parsed = streams
    .map<ParsedPoint | null>((row) => {
      const timestamp = parseISO(row.time);
      if (Number.isNaN(timestamp.getTime())) {
        return null;
      }

      return {
        timestamp,
        elapsedSeconds: 0,
        power: toFiniteNumber(row.power),
        heartrate: toFiniteNumber(row.heartrate),
      };
    })
    .filter((row): row is ParsedPoint => row != null)
    .sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime());

  if (!parsed.length) {
    return {
      points: [],
      restingHeartRate: null,
      maxHeartRate: null,
      avgPower60: null,
      avgPowerPct: null,
      avgHeartrate: null,
      avgPowerHr: null,
      currentDecoupling: null,
    };
  }

  const firstTimestamp = parsed[0].timestamp.getTime();
  const hrValues = parsed
    .map((point) => point.heartrate)
    .filter((value): value is number => value != null && value > 0);
  const resolvedMaxHeartRate =
    maxHeartRateInput != null && maxHeartRateInput > 0
      ? Math.round(maxHeartRateInput)
      : hrValues.length
        ? Math.round(Math.max(...hrValues))
        : null;
  const restingHeartRate = estimateRestingHeartRate(hrValues, resolvedMaxHeartRate);

  const points = parsed.map((point) => ({
    ...point,
    elapsedSeconds: Math.max(0, Math.round((point.timestamp.getTime() - firstTimestamp) / 1000)),
  }));

  const powerWindow: Array<{ elapsedSeconds: number; value: number }> = [];
  const ratioWindow: Array<{ elapsedSeconds: number; value: number }> = [];
  let powerSum = 0;
  let ratioSum = 0;

  const chartPoints = points.map<ChartPoint>((point) => {
    if (point.power != null) {
      powerWindow.push({ elapsedSeconds: point.elapsedSeconds, value: point.power });
      powerSum += point.power;
    }

    while (powerWindow.length && point.elapsedSeconds - powerWindow[0].elapsedSeconds > 60) {
      powerSum -= powerWindow.shift()?.value ?? 0;
    }

    const power60 = powerWindow.length ? powerSum / powerWindow.length : null;
    const powerPct = power60 != null && eftp != null && eftp > 0 ? (power60 / eftp) * 100 : null;
    const hrReservePct =
      point.heartrate != null && restingHeartRate != null && resolvedMaxHeartRate != null && resolvedMaxHeartRate > restingHeartRate
        ? clamp(((point.heartrate - restingHeartRate) / (resolvedMaxHeartRate - restingHeartRate)) * 100, 0, 100)
        : null;
    const powerHrRatio = power60 != null && point.heartrate != null && point.heartrate > 0 ? power60 / point.heartrate : null;

    if (powerHrRatio != null) {
      ratioWindow.push({ elapsedSeconds: point.elapsedSeconds, value: powerHrRatio });
      ratioSum += powerHrRatio;
    }

    while (ratioWindow.length && point.elapsedSeconds - ratioWindow[0].elapsedSeconds > 600) {
      ratioSum -= ratioWindow.shift()?.value ?? 0;
    }

    const ratio10 = ratioWindow.length ? ratioSum / ratioWindow.length : null;

    return {
      ...point,
      power60,
      powerPct,
      hrReservePct,
      powerHrRatio,
      ratio10,
      decoupling: null,
      decouplingDisplay: null,
    };
  });

  const totalDuration = chartPoints[chartPoints.length - 1]?.elapsedSeconds ?? 0;
  const baselineWindowSeconds = Math.min(totalDuration / 2, 3600);
  const baselineRatios = chartPoints
    .filter((point) => point.ratio10 != null && point.elapsedSeconds <= baselineWindowSeconds)
    .map((point) => point.ratio10 as number);
  const baselineRatio = average(baselineRatios);

  const pointsWithDecoupling = chartPoints.map<ChartPoint>((point) => {
    if (baselineRatio == null || point.ratio10 == null || point.ratio10 <= 0) {
      return point;
    }

    const decoupling = (baselineRatio / point.ratio10 - 1) * 100;
    return {
      ...point,
      decoupling,
      decouplingDisplay: Math.max(0, decoupling),
    };
  });

  const avgPower60 = average(pointsWithDecoupling.map((point) => point.power60));
  const avgHeartrate = average(pointsWithDecoupling.map((point) => point.heartrate));
  const avgPowerPct = avgPower60 != null && eftp != null && eftp > 0 ? (avgPower60 / eftp) * 100 : null;
  const avgPowerHr =
    avgPower60 != null && avgHeartrate != null && avgHeartrate > 0 ? avgPower60 / avgHeartrate : null;
  const currentDecoupling = [...pointsWithDecoupling]
    .reverse()
    .find((point) => point.decoupling != null)?.decoupling ?? null;

  return {
    points: pointsWithDecoupling,
    restingHeartRate,
    maxHeartRate: resolvedMaxHeartRate,
    avgPower60,
    avgPowerPct,
    avgHeartrate,
    avgPowerHr,
    currentDecoupling,
  };
}

function buildTooltip(point: ChartPoint) {
  const rows = [
    ["Elapsed", formatElapsedTooltip(point.elapsedSeconds)],
    ["Power", point.power60 == null ? "--" : `${formatNumber(point.power60)} W`],
    ["Power %", point.powerPct == null ? "--" : `${Math.round(point.powerPct)}%`],
    ["Heartrate", point.heartrate == null ? "--" : `${formatNumber(point.heartrate)} bpm`],
    ["HR reserve", point.hrReservePct == null ? "--" : `${Math.round(point.hrReservePct)}%`],
    ["Power/HR", point.powerHrRatio == null ? "--" : point.powerHrRatio.toFixed(2)],
    ["Decoupling", formatSignedPercent(point.decoupling)],
  ];

  return `
    <div class="mb-2 text-[11px] uppercase tracking-[0.24em] text-white/45">${format(point.timestamp, "EEE d MMM")} | ${formatElapsedTooltip(point.elapsedSeconds)}</div>
    <div class="grid gap-1 text-xs text-white/80">
      ${rows
        .map(
          ([label, value]) =>
            `<div class="flex justify-between gap-4"><span>${label}</span><span>${value}</span></div>`,
        )
        .join("")}
    </div>
  `;
}

function estimateRestingHeartRate(values: number[], maxHeartRate: number | null) {
  if (!values.length) return null;

  const sorted = [...values].sort((a, b) => a - b);
  const sampleCount = Math.max(3, Math.min(sorted.length, Math.ceil(sorted.length * 0.1)));
  const estimate = average(sorted.slice(0, sampleCount));
  if (estimate == null) return null;

  const minBound = 35;
  const maxBound = maxHeartRate != null ? Math.max(minBound, maxHeartRate - 25) : 90;
  return Math.round(clamp(estimate, minBound, maxBound));
}

function average(values: Array<number | null | undefined>) {
  const filtered = values.filter((value): value is number => value != null && Number.isFinite(value));
  if (!filtered.length) return null;
  return filtered.reduce((sum, value) => sum + value, 0) / filtered.length;
}

function toFiniteNumber(value: number | null | undefined) {
  return value != null && Number.isFinite(value) ? value : null;
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function roundUp(value: number, step: number) {
  return Math.ceil(value / step) * step;
}

function formatElapsedAxis(seconds: number) {
  const rounded = Math.max(0, Math.round(seconds));
  const hours = Math.floor(rounded / 3600);
  const minutes = Math.floor((rounded % 3600) / 60);
  const secs = rounded % 60;

  if (hours > 0) {
    return `${hours}:${String(minutes).padStart(2, "0")}`;
  }

  return `${minutes}:${String(secs).padStart(2, "0")}`;
}

function formatElapsedTooltip(seconds: number) {
  const rounded = Math.max(0, Math.round(seconds));
  const hours = Math.floor(rounded / 3600);
  const minutes = Math.floor((rounded % 3600) / 60);
  const secs = rounded % 60;

  if (hours > 0) {
    return `${hours}:${String(minutes).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  }

  return `${minutes}:${String(secs).padStart(2, "0")}`;
}

function formatHeartRate(value: number | null) {
  return value == null ? "--" : `${formatNumber(value)} bpm`;
}

function formatSignedPercent(value: number | null) {
  if (value == null || Number.isNaN(value)) return "--";
  return `${value > 0 ? "+" : ""}${value.toFixed(1)}%`;
}
