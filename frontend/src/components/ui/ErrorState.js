import { AlertTriangle, RefreshCw } from "lucide-react";

export default function ErrorState({ title = "Failed to load data", message, onRetry }) {
  return (
    <div className="bg-[#0D2235] border border-rose-500/20 rounded-2xl p-8 text-center flex flex-col items-center justify-center max-w-lg mx-auto my-6">
      <div className="w-12 h-12 rounded-2xl bg-rose-500/10 border border-rose-500/20 flex items-center justify-center text-rose-400 mb-4">
        <AlertTriangle className="w-6 h-6" />
      </div>
      <h3 className="font-heading font-bold text-base text-[#FAFAF7] mb-1">
        {title}
      </h3>
      <p className="text-xs text-[#A4B8C6] mb-5 max-w-sm">
        {message || "An unexpected error occurred while communicating with the service."}
      </p>
      {onRetry && (
        <button
          onClick={onRetry}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-[#FAFAF7] border border-white/10 text-xs font-semibold transition-colors"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Retry Request</span>
        </button>
      )}
    </div>
  );
}

