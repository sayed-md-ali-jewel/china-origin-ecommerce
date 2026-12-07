"use client";

import { useState, useEffect, useMemo } from "react";
import {
  Shield,
  History,
  Users,
  UserCheck,
  Briefcase,
  Search,
  Loader2,
} from "lucide-react";
import { toast } from "sonner";
import { formatDate } from "@/lib/utils";
import { ModernSelect } from "@/components/ui/ModernSelect";

export default function AdminRolesClient() {
  const [users, setUsers] = useState<any[]>([]);
  const [logs, setLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [userSearch, setUserSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [logSearch, setLogSearch] = useState("");
  const [moduleFilter, setModuleFilter] = useState("all");

  const fetchRoles = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/users/role");
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Admin permission required");
      setUsers(data.users || []);
      setLogs(data.logs || []);
    } catch (err: any) {
      toast.error(err.message || "Failed to load roles");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRoles();
  }, []);

  const handleRoleChange = async (userId: string, role: string) => {
    try {
      const res = await fetch("/api/admin/users/role", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId, role }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to update role");
      setUsers((prev) =>
        prev.map((u) => (u._id === userId ? { ...u, role: data.role } : u))
      );
      toast.success(`Updated role to ${role}`);
      fetchRoles();
    } catch (err: any) {
      toast.error(err.message || "Role update failed");
    }
  };

  const filteredUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    return users.filter((u) => {
      if (roleFilter !== "all" && u.role !== roleFilter) return false;
      if (!q) return true;
      return (
        (u.name || "").toLowerCase().includes(q) ||
        (u.email || "").toLowerCase().includes(q)
      );
    });
  }, [users, userSearch, roleFilter]);

  const modules = useMemo(
    () =>
      Array.from(
        new Set(logs.map((l) => String(l.module || "").toUpperCase()).filter(Boolean))
      ),
    [logs]
  );

  const filteredLogs = useMemo(() => {
    const q = logSearch.trim().toLowerCase();
    return logs.filter((l) => {
      if (
        moduleFilter !== "all" &&
        String(l.module || "").toUpperCase() !== moduleFilter
      ) {
        return false;
      }
      if (!q) return true;
      return (
        (l.summary || "").toLowerCase().includes(q) ||
        (l.actorName || "").toLowerCase().includes(q) ||
        (l.action || "").toLowerCase().includes(q)
      );
    });
  }, [logs, logSearch, moduleFilter]);

  const adminManagerCount = users.filter(
    (u) => u.role === "admin" || u.role === "manager"
  ).length;
  const staffCount = users.filter((u) => u.role === "sales_staff").length;

  const moduleBadgeClass = (mod: string) => {
    const m = (mod || "").toUpperCase();
    if (m === "SALES") return "bg-emerald-50 text-emerald-700 border-emerald-200";
    if (m === "INVENTORY") return "bg-amber-50 text-amber-700 border-amber-200";
    if (m === "WHOLESALE") return "bg-sky-50 text-sky-700 border-sky-200";
    return "bg-indigo-50 text-indigo-700 border-indigo-200";
  };

  return (
    <div className="space-y-4">
      {/* KPI Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="bg-white dark:bg-zinc-900 border border-[#E8EAEF] dark:border-zinc-800 rounded-[5px] p-4 flex items-start justify-between gap-3">
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Total Accounts
            </span>
            <p className="text-xl font-bold text-slate-900 dark:text-zinc-50 mt-1">
              {users.length}
            </p>
          </div>
          <span className="w-9 h-9 rounded-[5px] bg-indigo-50 border border-indigo-200 text-indigo-600 flex items-center justify-center shrink-0">
            <Users className="w-4 h-4" />
          </span>
        </div>

        <div className="bg-white dark:bg-zinc-900 border border-[#E8EAEF] dark:border-zinc-800 rounded-[5px] p-4 flex items-start justify-between gap-3">
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-emerald-600">
              Admins &amp; Managers
            </span>
            <p className="text-xl font-bold text-emerald-600 mt-1">
              {adminManagerCount}
            </p>
          </div>
          <span className="w-9 h-9 rounded-[5px] bg-emerald-50 border border-emerald-200 text-emerald-600 flex items-center justify-center shrink-0">
            <UserCheck className="w-4 h-4" />
          </span>
        </div>

        <div className="bg-white dark:bg-zinc-900 border border-[#E8EAEF] dark:border-zinc-800 rounded-[5px] p-4 flex items-start justify-between gap-3">
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-sky-600">
              Sales Staff
            </span>
            <p className="text-xl font-bold text-slate-900 dark:text-zinc-50 mt-1">
              {staffCount}
            </p>
          </div>
          <span className="w-9 h-9 rounded-[5px] bg-sky-50 border border-sky-200 text-sky-600 flex items-center justify-center shrink-0">
            <Briefcase className="w-4 h-4" />
          </span>
        </div>

        <div className="bg-white dark:bg-zinc-900 border border-[#E8EAEF] dark:border-zinc-800 rounded-[5px] p-4 flex items-start justify-between gap-3">
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-amber-600">
              Audit Events
            </span>
            <p className="text-xl font-bold text-slate-900 dark:text-zinc-50 mt-1">
              {logs.length}
            </p>
          </div>
          <span className="w-9 h-9 rounded-[5px] bg-amber-50 border border-amber-200 text-amber-600 flex items-center justify-center shrink-0">
            <History className="w-4 h-4" />
          </span>
        </div>
      </div>

      {/* Main 2-Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* RBAC Users Table */}
        <div className="lg:col-span-7 bg-white dark:bg-zinc-900 border border-[#E8EAEF] dark:border-zinc-800 rounded-[5px] p-4 space-y-3.5">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#E8EAEF] dark:border-zinc-800">
            <div className="flex items-center gap-2">
              <span className="w-7 h-7 rounded-[5px] bg-indigo-50 border border-indigo-200 text-indigo-600 flex items-center justify-center shrink-0">
                <Shield className="w-3.5 h-3.5" />
              </span>
              <div>
                <h2 className="text-sm font-semibold text-slate-900 dark:text-white leading-tight">
                  Role-Based Access Control (RBAC)
                </h2>
                <p className="text-[11px] text-slate-400">
                  Assign Admin, Manager, or Sales Staff permissions
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative w-48 rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-blue-600 transition-colors">
                <label className="absolute -top-2 left-2.5 bg-white dark:bg-zinc-900 px-1 !text-[10px] font-semibold !text-slate-500">
                  Search User
                </label>
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                  placeholder="Name or email..."
                  className="w-full h-9 pl-8 pr-2.5 !bg-transparent !border-0 !ring-0 text-xs text-slate-800 dark:text-zinc-100 focus:!outline-none"
                />
              </div>

              <div className="relative w-36">
                <label className="absolute -top-2 left-2.5 z-10 bg-white dark:bg-zinc-900 px-1 !text-[10px] font-semibold !text-slate-500">
                  Filter Role
                </label>
                <ModernSelect
                  value={roleFilter}
                  onChange={setRoleFilter}
                  ariaLabel="Filter Role"
                  className="w-full"
                  triggerClassName="w-full h-9 !rounded-[5px] border-slate-200 dark:border-zinc-700 !bg-white dark:!bg-zinc-900 text-xs"
                  options={[
                    { value: "all", label: "All Roles" },
                    { value: "admin", label: "Admin" },
                    { value: "manager", label: "Manager" },
                    { value: "sales_staff", label: "Sales Staff" },
                    { value: "user", label: "Customer" },
                  ]}
                />
              </div>
            </div>
          </div>

          <div className="overflow-x-auto max-h-[500px] border border-[#E8EAEF] dark:border-zinc-800 rounded-[5px]">
            <table className="w-full text-xs text-left">
              <thead className="sticky top-0 z-10">
                <tr className="bg-[#FAFBFD] dark:bg-zinc-800 text-slate-500 uppercase font-mono text-[10px] border-b border-[#E8EAEF] dark:border-zinc-700">
                  <th className="py-2.5 px-3">User</th>
                  <th className="py-2.5 px-3">Account</th>
                  <th className="py-2.5 px-3 w-44">Role</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E8EAEF] dark:divide-zinc-800">
                {loading ? (
                  <tr>
                    <td colSpan={3} className="py-10 text-center text-slate-400">
                      <Loader2 className="w-5 h-5 animate-spin mx-auto mb-1 text-indigo-600" />
                      Loading users...
                    </td>
                  </tr>
                ) : filteredUsers.length === 0 ? (
                  <tr>
                    <td colSpan={3} className="py-10 text-center text-slate-400">
                      No matching users found
                    </td>
                  </tr>
                ) : (
                  filteredUsers.map((u) => (
                    <tr
                      key={u._id}
                      className="hover:bg-[#FAFBFD] dark:hover:bg-zinc-800/40 transition-colors"
                    >
                      <td className="py-2.5 px-3">
                        <div className="flex items-center gap-2.5">
                          <span className="w-7 h-7 rounded-[5px] bg-indigo-50 border border-indigo-200/80 text-indigo-700 font-bold text-[11px] flex items-center justify-center shrink-0">
                            {(u.name || "U").charAt(0).toUpperCase()}
                          </span>
                          <div className="min-w-0">
                            <div className="font-semibold text-slate-900 dark:text-zinc-100 truncate">
                              {u.name}
                            </div>
                            <div className="text-[11px] text-slate-400 truncate">
                              {u.email}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="py-2.5 px-3">
                        <span className="px-2 py-0.5 rounded-[5px] bg-slate-100 dark:bg-zinc-800 text-[10px] font-semibold capitalize text-slate-600 dark:text-zinc-300">
                          {u.accountType || "retail"}
                        </span>
                      </td>
                      <td className="py-2.5 px-3">
                        <ModernSelect
                          value={u.role}
                          onChange={(val) => handleRoleChange(u._id, val)}
                          ariaLabel={`Role for ${u.name}`}
                          className="w-full"
                          triggerClassName="w-full h-8 !rounded-[5px] border-slate-200 dark:border-zinc-700 !bg-white dark:!bg-zinc-900 text-xs font-semibold"
                          options={[
                            { value: "user", label: "Customer (User)" },
                            { value: "sales_staff", label: "Sales Staff" },
                            { value: "manager", label: "Manager" },
                            { value: "admin", label: "Admin" },
                          ]}
                        />
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* System Audit & Transaction Logs */}
        <div className="lg:col-span-5 bg-white dark:bg-zinc-900 border border-[#E8EAEF] dark:border-zinc-800 rounded-[5px] p-4 space-y-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2.5 pb-3 border-b border-[#E8EAEF] dark:border-zinc-800">
            <div className="flex items-center gap-2">
              <span className="w-7 h-7 rounded-[5px] bg-amber-50 border border-amber-200 text-amber-600 flex items-center justify-center shrink-0">
                <History className="w-3.5 h-3.5" />
              </span>
              <div>
                <h2 className="text-sm font-semibold text-slate-900 dark:text-white leading-tight">
                  System Audit Logs
                </h2>
                <p className="text-[11px] text-slate-400">
                  {filteredLogs.length} recorded events
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <div className="relative w-36 rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-blue-600 transition-colors">
                <label className="absolute -top-2 left-2 bg-white dark:bg-zinc-900 px-1 !text-[10px] font-semibold !text-slate-500">
                  Search Logs
                </label>
                <Search className="w-3 h-3 text-slate-400 absolute left-2 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={logSearch}
                  onChange={(e) => setLogSearch(e.target.value)}
                  placeholder="Filter..."
                  className="w-full h-9 pl-7 pr-2 !bg-transparent !border-0 !ring-0 text-xs text-slate-800 dark:text-zinc-100 focus:!outline-none"
                />
              </div>

              <div className="relative w-32">
                <label className="absolute -top-2 left-2 z-10 bg-white dark:bg-zinc-900 px-1 !text-[10px] font-semibold !text-slate-500">
                  Module
                </label>
                <ModernSelect
                  value={moduleFilter}
                  onChange={setModuleFilter}
                  ariaLabel="Filter Module"
                  className="w-full"
                  triggerClassName="w-full h-9 !rounded-[5px] border-slate-200 dark:border-zinc-700 !bg-white dark:!bg-zinc-900 text-xs"
                  options={[
                    { value: "all", label: "All" },
                    ...modules.map((m) => ({ value: m, label: m })),
                  ]}
                />
              </div>
            </div>
          </div>

          <div className="space-y-2 max-h-[500px] overflow-y-auto pr-1">
            {loading ? (
              <div className="py-10 text-center text-xs text-slate-400">
                Loading audit logs...
              </div>
            ) : filteredLogs.length === 0 ? (
              <div className="py-10 text-center text-xs text-slate-400">
                No audit events match your filter
              </div>
            ) : (
              filteredLogs.map((log) => (
                <div
                  key={log._id}
                  className="p-3 rounded-[5px] bg-[#FAFBFD] dark:bg-zinc-800/40 border border-[#E8EAEF] dark:border-zinc-800 hover:border-indigo-200 transition-colors text-xs space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`px-1.5 py-0.5 rounded-[4px] border font-mono font-bold text-[10px] uppercase ${moduleBadgeClass(
                        log.module
                      )}`}
                    >
                      {log.module} &bull; {log.action}
                    </span>
                    <span className="text-[10px] text-slate-400 shrink-0">
                      {formatDate(log.createdAt)}
                    </span>
                  </div>
                  <p className="text-slate-800 dark:text-zinc-200 leading-snug">
                    {log.summary}
                  </p>
                  <p className="text-[10.5px] text-slate-400">
                    By <span className="font-medium text-slate-600 dark:text-zinc-300">{log.actorName}</span> ({log.actorRole})
                  </p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
