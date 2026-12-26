import type { ReactNode } from "react";
import type { Tone } from "@/components/ui";

const ICON_TONE: Record<Tone, string> = {
  neutral: "bg-brand-50 text-brand-700",
  warning: "bg-amber-50 text-amber-700",
  danger: "bg-red-50 text-red-700",
  success: "bg-emerald-50 text-emerald-700",
};

export default function StatCard({
  label,
  value,
  icon,
  tone = "neutral",
}: {
  label: string;
  value: string | number;
  icon: ReactNode;
  tone?: Tone;
}) {
  return (
    <div className="flex flex-col rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
      <div className="flex flex-1 items-start justify-between gap-2">
        <div className="text-xs font-medium text-slate-600">{label}</div>
        <span
          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${ICON_TONE[tone]}`}
        >
          {icon}
        </span>
      </div>
      <div className="mt-1 text-3xl font-semibold tracking-tight tabular-nums text-slate-900">
        {value}
      </div>
    </div>
  );
}
