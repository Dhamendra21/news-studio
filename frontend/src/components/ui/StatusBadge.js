export default function StatusBadge({ status, size = "md" }) {
  const normalized = (status || "").toUpperCase();

  const styles = {
    // Content Statuses
    IDEA: "bg-blue-500/10 text-blue-400 border-blue-500/20",
    RESEARCH: "bg-purple-500/10 text-purple-400 border-purple-500/20",
    SCRIPT: "bg-indigo-500/10 text-indigo-400 border-indigo-500/20",
    PRODUCTION: "bg-amber-500/10 text-amber-400 border-amber-500/20",
    REVIEW: "bg-orange-500/10 text-orange-400 border-orange-500/20",
    APPROVED: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
    PUBLISHED: "bg-teal-500/10 text-teal-300 border-teal-500/20",
    REJECTED: "bg-rose-500/10 text-rose-400 border-rose-500/20",

    // System/General Statuses
    SUCCESS: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
    FAILED: "bg-rose-500/10 text-rose-400 border-rose-500/20",
    PARTIAL: "bg-amber-500/10 text-amber-400 border-amber-500/20",
    PENDING: "bg-yellow-500/10 text-yellow-400 border-yellow-500/20",
    ACTIVE: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
    INACTIVE: "bg-gray-500/10 text-gray-400 border-gray-500/20",
  };

  const badgeStyle = styles[normalized] || "bg-white/5 text-[#A4B8C6] border-white/10";
  const sizeStyle = size === "sm" ? "px-2 py-0.5 text-[10px]" : "px-2.5 py-1 text-xs";

  return (
    <span
      className={`inline-flex items-center gap-1.5 font-semibold rounded-lg border uppercase tracking-wider ${sizeStyle} ${badgeStyle}`}
    >
      <span className="w-1.5 h-1.5 rounded-full bg-current opacity-70" />
      {normalized}
    </span>
  );
}

