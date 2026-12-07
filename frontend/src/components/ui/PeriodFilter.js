import { useState } from "react";
import { ChevronDown } from "lucide-react";

export const PERIOD_OPTIONS = [
  { label: "7 Days", value: "7" },
  { label: "14 Days", value: "14" },
  { label: "30 Days", value: "30" },
  { label: "60 Days", value: "60" },
  { label: "90 Days", value: "90" },
  { label: "365 Days", value: "365" },
];

export default function PeriodFilter({ selected, onChange }) {
  return (
    <div className="inline-flex items-center p-1 bg-[#0D2235] border border-white/10 rounded-xl">
      {PERIOD_OPTIONS.map((opt) => {
        const isSelected = selected === opt.value;
        return (
          <button
            key={opt.value}
            onClick={() => onChange(opt.value)}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all duration-150 ${
              isSelected
                ? "bg-[#FFB800] text-[#071A2B] shadow-sm"
                : "text-[#7E97AA] hover:text-[#FAFAF7] hover:bg-white/5"
            }`}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}

