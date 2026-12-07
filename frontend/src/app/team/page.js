"use client";

import { useState } from "react";
import AppShell from "@/components/layout/AppShell";
import StatusBadge from "@/components/ui/StatusBadge";
import ErrorState from "@/components/ui/ErrorState";
import LoadingSpinner from "@/components/ui/LoadingSpinner";
import {
  useGetUsersQuery,
  useCreateUserMutation,
} from "@/services/api/endpoints/usersApi";
import {
  Users,
  UserPlus,
  Shield,
  Mail,
  Calendar,
  Lock,
  CheckCircle2,
  X,
  UserX,
} from "lucide-react";

export default function TeamManagementPage() {
  const { data: usersData, isLoading, isError, error, refetch } = useGetUsersQuery();
  const [createUserTrigger, { isLoading: isCreating }] = useCreateUserMutation();

  const [showInviteModal, setShowInviteModal] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("REPORTER_VIEWER");
  const [formError, setFormError] = useState("");

  const memberList = usersData || [];

  const handleCreateUser = async (e) => {
    e.preventDefault();
    setFormError("");
    try {
      await createUserTrigger({ name, email, password, role }).unwrap();
      setShowInviteModal(false);
      setName("");
      setEmail("");
      setPassword("");
      refetch();
    } catch (err) {
      setFormError(err?.data?.message || err.message || "Failed to create user");
    }
  };

  return (
    <AppShell>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <h2 className="font-heading font-extrabold text-2xl text-[#F7F4EF] tracking-tight">
              Newsroom Staff & Role Permissions
            </h2>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
              MONGODB USERS
            </span>
          </div>
          <p className="text-xs text-[#AAA5A0]">
            RBAC security tiering: SUPER_ADMIN, EDITOR_MANAGER, and REPORTER_VIEWER
          </p>
        </div>

        <button
          onClick={() => setShowInviteModal(true)}
          className="flex items-center gap-2 px-4 py-2 rounded-lg bg-[#FF5A36] hover:bg-[#E44825] text-white text-xs font-bold transition-colors"
        >
          <UserPlus className="w-3.5 h-3.5" />
          Add Newsroom Staff
        </button>
      </div>

      {isLoading ? (
        <LoadingSpinner
          size="lg"
          message="Loading newsroom staff directory..."
          fullScreen={true}
        />
      ) : isError ? (
        <ErrorState
          title="Could Not Retrieve Users"
          message={error?.data?.message || "Super Admin privilege required to manage users."}
          onRetry={refetch}
        />
      ) : memberList.length === 0 ? (
        <div className="text-center py-16 bg-[#202124] border border-[#3B3B3F] rounded-xl p-6">
          <UserX className="w-10 h-10 text-[#AAA5A0] mx-auto mb-3" />
          <h3 className="font-heading font-bold text-base text-[#F7F4EF] mb-1">
            No Users Registered
          </h3>
          <p className="text-xs text-[#AAA5A0] max-w-sm mx-auto mb-4">
            Click Add Newsroom Staff to invite team members and assign roles.
          </p>
          <button
            onClick={() => setShowInviteModal(true)}
            className="px-4 py-2 rounded-lg bg-[#FF5A36] text-white text-xs font-bold"
          >
            Create Staff Member
          </button>
        </div>
      ) : (
        <div className="bg-[#202124] border border-[#3B3B3F] rounded-xl overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#3B3B3F] bg-[#171719]/40 text-[11px] font-bold text-[#AAA5A0] uppercase tracking-wider">
                  <th className="py-3 px-4">Member Name</th>
                  <th className="py-3 px-4">Email Address</th>
                  <th className="py-3 px-4">Role Tier</th>
                  <th className="py-3 px-4">Registered Date</th>
                  <th className="py-3 px-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#3B3B3F] text-xs">
                {memberList.map((user) => (
                  <tr
                    key={user._id}
                    className="hover:bg-[#292A2E]/50 transition-colors"
                  >
                    <td className="py-3.5 px-4 font-semibold text-[#F7F4EF]">
                      <div className="flex items-center gap-3">
                        <div className="w-7 h-7 rounded-full bg-[#FF5A36]/10 text-[#FF5A36] border border-[#FF5A36]/30 flex items-center justify-center font-bold text-xs">
                          {user.name ? user.name[0].toUpperCase() : "U"}
                        </div>
                        {user.name}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-[#AAA5A0]">
                      <div className="flex items-center gap-1.5">
                        <Mail className="w-3.5 h-3.5 text-[#AAA5A0]" />
                        {user.email}
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                          user.role === "SUPER_ADMIN"
                            ? "bg-red-500/10 text-red-400 border border-red-500/20"
                            : user.role === "EDITOR_MANAGER"
                            ? "bg-[#FF5A36]/10 text-[#FF5A36] border border-[#FF5A36]/20"
                            : "bg-blue-500/10 text-blue-400 border border-blue-500/20"
                        }`}
                      >
                        <Shield className="w-3 h-3" />
                        {user.role}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-[#AAA5A0]">
                      {user.createdAt
                        ? new Date(user.createdAt).toLocaleDateString()
                        : "N/A"}
                    </td>
                    <td className="py-3.5 px-4">
                      <StatusBadge status={user.status || "ACTIVE"} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Invite/Create Modal */}
      {showInviteModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <div className="bg-[#202124] border border-[#3B3B3F] rounded-2xl max-w-md w-full p-6 shadow-2xl relative">
            <button
              onClick={() => setShowInviteModal(false)}
              className="absolute top-4 right-4 text-[#AAA5A0] hover:text-[#F7F4EF]"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="font-heading font-extrabold text-lg text-[#F7F4EF] mb-1">
              Add Newsroom Member
            </h3>
            <p className="text-xs text-[#AAA5A0] mb-5">
              Create credentials directly in MongoDB with specific RBAC permissions
            </p>

            {formError && (
              <div className="p-3 mb-4 rounded-lg bg-red-500/10 border border-red-500/20 text-xs text-red-400">
                {formError}
              </div>
            )}

            <form onSubmit={handleCreateUser} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#F7F4EF] mb-1">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Ramesh Kumar"
                  className="w-full px-3 py-2 rounded-lg bg-[#171719] border border-[#3B3B3F] text-xs text-[#F7F4EF] focus:outline-none focus:border-[#FF5A36]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#F7F4EF] mb-1">
                  Email Address
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="ramesh@newsroom.ai"
                  className="w-full px-3 py-2 rounded-lg bg-[#171719] border border-[#3B3B3F] text-xs text-[#F7F4EF] focus:outline-none focus:border-[#FF5A36]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#F7F4EF] mb-1">
                  Temporary Password
                </label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 8 characters"
                  className="w-full px-3 py-2 rounded-lg bg-[#171719] border border-[#3B3B3F] text-xs text-[#F7F4EF] focus:outline-none focus:border-[#FF5A36]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#F7F4EF] mb-1">
                  Access Role
                </label>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#171719] border border-[#3B3B3F] text-xs text-[#F7F4EF] focus:outline-none focus:border-[#FF5A36]"
                >
                  <option value="REPORTER_VIEWER">REPORTER_VIEWER (Read Wire & Analytics)</option>
                  <option value="EDITOR_MANAGER">EDITOR_MANAGER (Article Approvals & Studio)</option>
                  <option value="SUPER_ADMIN">SUPER_ADMIN (Full Administrative Control)</option>
                </select>
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowInviteModal(false)}
                  className="px-4 py-2 rounded-lg bg-[#292A2E] text-xs text-[#F7F4EF]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isCreating}
                  className="px-4 py-2 rounded-lg bg-[#FF5A36] text-white text-xs font-bold disabled:opacity-50"
                >
                  {isCreating ? "Saving to Database..." : "Save Staff Member"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AppShell>
  );
}
