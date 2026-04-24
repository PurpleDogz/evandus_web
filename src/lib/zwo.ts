export type ZwoSegment = {
  kind: "steady" | "ramp";
  startSeconds: number;
  durationSeconds: number;
  startPct: number;
  endPct: number;
};

export type ZwoPreview = {
  segments: ZwoSegment[];
  totalSeconds: number;
  maxPct: number;
};

export function parseZwoPreview(xml: string): ZwoPreview | null {
  if (!xml.trim()) {
    return null;
  }

  const segments: ZwoSegment[] = [];
  const tagRegex = /<([A-Za-z]+)\b([^>]*)\/?>/g;
  let elapsed = 0;

  for (const match of xml.matchAll(tagRegex)) {
    const [, rawTag, attrSource] = match;
    const tag = rawTag.toLowerCase();
    const attrs = parseAttributes(attrSource);

    if (tag === "steadystate") {
      const duration = getNumber(attrs, "Duration");
      const power = getNumber(attrs, "Power");
      if (duration > 0 && power > 0) {
        segments.push({
          kind: "steady",
          startSeconds: elapsed,
          durationSeconds: duration,
          startPct: power,
          endPct: power,
        });
        elapsed += duration;
      }
      continue;
    }

    if (tag === "warmup" || tag === "cooldown" || tag === "ramp") {
      const duration = getNumber(attrs, "Duration");
      const startPct = getNumber(attrs, "PowerLow", getNumber(attrs, "Power"));
      const endPct = getNumber(attrs, "PowerHigh", startPct);
      if (duration > 0 && startPct > 0 && endPct > 0) {
        segments.push({
          kind: startPct === endPct ? "steady" : "ramp",
          startSeconds: elapsed,
          durationSeconds: duration,
          startPct,
          endPct,
        });
        elapsed += duration;
      }
      continue;
    }

    if (tag === "intervalst" || tag === "intervalsm") {
      const repeat = Math.max(1, Math.round(getNumber(attrs, "Repeat")));
      const onDuration = getNumber(attrs, "OnDuration");
      const offDuration = getNumber(attrs, "OffDuration");
      const onPower = getNumber(attrs, "OnPower");
      const offPower = getNumber(attrs, "OffPower");

      for (let index = 0; index < repeat; index += 1) {
        if (onDuration > 0 && onPower > 0) {
          segments.push({
            kind: "steady",
            startSeconds: elapsed,
            durationSeconds: onDuration,
            startPct: onPower,
            endPct: onPower,
          });
          elapsed += onDuration;
        }

        if (offDuration > 0 && offPower > 0) {
          segments.push({
            kind: "steady",
            startSeconds: elapsed,
            durationSeconds: offDuration,
            startPct: offPower,
            endPct: offPower,
          });
          elapsed += offDuration;
        }
      }
    }
  }

  if (!segments.length || elapsed <= 0) {
    return null;
  }

  return {
    segments,
    totalSeconds: elapsed,
    maxPct: Math.max(1.2, ...segments.flatMap((segment) => [segment.startPct, segment.endPct])),
  };
}

function parseAttributes(source: string) {
  const attrs: Record<string, string> = {};
  const attrRegex = /([A-Za-z]+)="([^"]*)"/g;

  for (const match of source.matchAll(attrRegex)) {
    attrs[match[1]] = match[2];
  }

  return attrs;
}

function getNumber(attrs: Record<string, string>, key: string, fallback = 0) {
  const value = Number(attrs[key]);
  return Number.isFinite(value) ? value : fallback;
}
