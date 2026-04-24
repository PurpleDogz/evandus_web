import Link from "next/link";

import { cn } from "@/lib/utils";

export type ViewToggleItem = {
  href: string;
  label: string;
  active?: boolean;
};

export function ViewToggle({ items }: { items: ViewToggleItem[] }) {
  return (
    <div className="inline-flex flex-wrap rounded-full border border-white/10 bg-[#07121f] p-1">
      {items.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          aria-current={item.active ? "page" : undefined}
          className={cn(
            "rounded-full px-4 py-2 text-sm font-medium transition",
            item.active
              ? "bg-sky-400 text-slate-950 shadow-[0_10px_24px_-16px_rgba(56,189,248,0.95)]"
              : "text-white/60 hover:bg-white/6 hover:text-white",
          )}
        >
          {item.label}
        </Link>
      ))}
    </div>
  );
}
