"use client";

import { useState } from "react";
import AppShell from "@/components/layout/AppShell";
import ErrorState from "@/components/ui/ErrorState";
import { CardSkeleton } from "@/components/ui/Skeleton";
import { useGetAuditLogsQuery } from "@/services/api/endpoints/auditApi";
import {
  FolderOpen,
  Search,
  Filter,
  FileImage,
  Video,
  Clock,
  Shield,
  Layers,
  Database,
  User,
} from "lucide-react";

export default function MediaLibraryPage() {
  const [search, setSearch] = useState("");
  const { data: auditData, isLoading, isError, error, refetch } = useGetAuditLogsQuery({ limit: 50 });

  const logs = auditData?.logs || [];

  const filteredLogs = logs.filter((log) => {
    if (!search) return true;
    return (
      log.action?.toLowerCase().includes(search.toLowerCase()) ||
      log.resource?.toLowerCase().includes(search.toLowerCase()) ||
      log.userId?.name?.toLowerCase().includes(search.toLowerCase())
    );
  });

  return (
    <AppShell>
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <h2 className="font-heading font-extrabold text-2xl text-[#F7F4EF] tracking-tight">
              System Audit & Newsroom Event Logs
            </h2>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
              MONGODB AUDIT LOGS
            </span>
          </div>
          <p className="text-xs text-[#AAA5A0]">
            Immutable chronological trace of editorial approvals, system actions, and auth events
          </p>
        </div>

        {/* Search */}
        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 text-[#AAA5A0] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search action or user..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 rounded-lg bg-[#202124] border border-[#3B3B3F] text-xs text-[#F7F4EF] placeholder:text-[#AAA5A0] focus:outline-none focus:border-[#FF5A36]"
          />
        </div>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 gap-4">
          <CardSkeleton count={4} />
        </div>
      ) : isError ? (
        <ErrorState
          title="Could Not Retrieve Audit Trail"
          message={error?.data?.message || "Super Admin privileges required to view system audit logs."}
          onRetry={refetch}
        />
      ) : filteredLogs.length === 0 ? (
        <div className="text-center py-16 bg-[#202124] border border-[#3B3B3F] rounded-xl p-6">
          <Database className="w-10 h-10 text-[#AAA5A0] mx-auto mb-3" />
          <h3 className="font-heading font-bold text-base text-[#F7F4EF] mb-1">
            No Audit Logs Recorded Yet
          </h3>
          <p className="text-xs text-[#AAA5A0] max-w-sm mx-auto">
            Audit events will appear here as users login, configure wire sources, or change editorial statuses.
          </p>
        </div>
      ) : (
        <div className="bg-[#202124] border border-[#3B3B3F] rounded-xl overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#3B3B3F] bg-[#171719]/40 text-[11px] font-bold text-[#AAA5A0] uppercase tracking-wider">
                  <th className="py-3 px-4">Action</th>
                  <th className="py-3 px-4">Resource</th>
                  <th className="py-3 px-4">Triggered By</th>
                  <th className="py-3 px-4">Timestamp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#3B3B3F] text-xs">
                {filteredLogs.map((log) => (
                  <tr
                    key={log._id}
                    className="hover:bg-[#292A2E]/50 transition-colors"
                  >
                    <td className="py-3.5 px-4 font-semibold text-[#F7F4EF]">
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#FF5A36]/10 text-[#FF5A36] border border-[#FF5A36]/20">
                        {log.action}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-[#AAA5A0] font-mono text-[11px]">
                      {log.resource || "SYSTEM"}
                    </td>
                    <td className="py-3.5 px-4 text-[#F7F4EF]">
                      <div className="flex items-center gap-1.5">
                        <User className="w-3 h-3 text-[#AAA5A0]" />
                        <span>{log.userId?.name || "System Automated"}</span>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-[#AAA5A0]">
                      {log.createdAt
                        ? new Date(log.createdAt).toLocaleString()
                        : "Just now"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </AppShell>
  );
}
