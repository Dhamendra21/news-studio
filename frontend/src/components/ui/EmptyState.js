import { FolderSearch } from "lucide-react";

export default function EmptyState({
  icon: Icon = FolderSearch,
  title = "No items found",
  description = "Get started by creating a new record or refreshing the data.",
  actionLabel = null,
  onAction = null,
}) {
  return (
    <div className="bg-[#0D2235]/60 border border-white/5 rounded-2xl p-8 text-center flex flex-col items-center justify-center my-4">
      <div className="w-12 h-12 rounded-2xl bg-[#102B40] border border-white/5 flex items-center justify-center text-[#7E97AA] mb-4">
        <Icon className="w-6 h-6" />
      </div>
      <h3 className="font-heading font-semibold text-sm text-[#FAFAF7] mb-1">
        {title}
      </h3>
      <p className="text-xs text-[#7E97AA] max-w-sm mb-4">{description}</p>
      {actionLabel && onAction && (
        <button
          onClick={onAction}
          className="px-4 py-2 rounded-xl bg-[#FFB800] text-[#071A2B] font-semibold text-xs tracking-tight shadow-md shadow-[#FFB800]/10 hover:brightness-105 active:scale-[0.98] transition-all"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}

