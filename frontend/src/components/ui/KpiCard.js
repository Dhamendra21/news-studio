import { TrendingUp, TrendingDown, Minus } from "lucide-react";

export default function KpiCard({
  title,
  value,
  change,
  changeType = "positive", // 'positive' | 'negative' | 'neutral'
  period = "vs last period",
  icon: Icon,
  badgeText = null,
  isLive = false,
}) {
  const isPositive = changeType === "positive";
  const isNegative = changeType === "negative";

  return (
    <div className="relative overflow-hidden bg-[#0D2235] border border-white/10 rounded-2xl p-5 hover:border-[#FFB800]/40 transition-all duration-200 group shadow-lg shadow-black/20">
      {/* Background ambient glow on hover */}
      <div className="absolute top-0 right-0 w-32 h-32 bg-[#FFB800]/5 rounded-full blur-2xl pointer-events-none group-hover:bg-[#FFB800]/10 transition-all duration-300" />

      <div className="flex items-start justify-between gap-3 mb-3">
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-[#A4B8C6] tracking-wide uppercase">
            {title}
          </span>
          {isLive ? (
            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[9px] font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              LIVE
            </span>
          ) : badgeText ? (
            <span className="px-1.5 py-0.5 rounded-md text-[10px] font-medium bg-white/5 text-[#7E97AA]">
              {badgeText}
            </span>
          ) : null}
        </div>

        {Icon && (
          <div className="w-9 h-9 rounded-xl bg-[#102B40] border border-white/5 flex items-center justify-center text-[#FFB800] group-hover:scale-110 transition-transform">
            <Icon className="w-4 h-4" />
          </div>
        )}
      </div>

      <div className="flex items-baseline gap-2 mb-2">
        <span className="font-heading font-extrabold text-2xl lg:text-3xl text-[#FAFAF7] tracking-tight">
          {value}
        </span>
      </div>

      {change !== undefined && change !== null && (
        <div className="flex items-center gap-1.5 text-xs">
          <span
            className={`flex items-center gap-0.5 font-semibold ${
              isPositive
                ? "text-emerald-400"
                : isNegative
                ? "text-rose-400"
                : "text-[#7E97AA]"
            }`}
          >
            {isPositive && <TrendingUp className="w-3.5 h-3.5" />}
            {isNegative && <TrendingDown className="w-3.5 h-3.5" />}
            {!isPositive && !isNegative && <Minus className="w-3.5 h-3.5" />}
            {change}
          </span>
          <span className="text-[#7E97AA] text-[11px] truncate">{period}</span>
        </div>
      )}
    </div>
  );
}

