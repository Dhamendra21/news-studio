export function Skeleton({ className = "" }) {
  return (
    <div
      className={`animate-pulse bg-white/[0.04] border border-white/5 rounded-xl ${className}`}
    />
  );
}

export function CardSkeleton() {
  return (
    <div className="bg-[#0D2235] border border-white/10 rounded-2xl p-5 space-y-3">
      <Skeleton className="h-4 w-1/3" />
      <Skeleton className="h-8 w-2/3" />
      <Skeleton className="h-3 w-1/2" />
    </div>
  );
}

