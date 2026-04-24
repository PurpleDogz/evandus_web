"use client";

import { cn } from "@/lib/utils";

export type SportSelectorItem = {
  value: string;
  label: string;
  count?: number;
};

export function SportSelectorTabs({
  items,
  value,
  onChange,
}: {
  items: SportSelectorItem[];
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {items.map((item) => (
        <button
          key={item.value}
          type="button"
          onClick={() => onChange(item.value)}
          className={cn(
            "inline-flex items-center gap-2 rounded-full border px-3 py-2 text-sm transition",
            item.value === value
              ? "border-cyan-300 bg-cyan-300/14 text-cyan-100"
              : "border-white/10 bg-white/4 text-white/62 hover:bg-white/8 hover:text-white",
          )}
        >
          <span>{item.label}</span>
          {item.count != null ? (
            <span
              className={cn(
                "rounded-full px-2 py-0.5 text-[11px]",
                item.value === value ? "bg-cyan-100/14 text-cyan-100" : "bg-white/7 text-white/55",
              )}
            >
              {item.count}
            </span>
          ) : null}
        </button>
      ))}
    </div>
  );
}
