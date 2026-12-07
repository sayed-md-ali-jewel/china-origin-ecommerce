"use client";

import { useState } from "react";
import { IUser } from "@/types";
import { Check, X, Plus, Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { AdminBadge, AdminButton, AdminCard, AdminModal } from "./ui/AdminUI";
import ConfirmDialog from "./ui/ConfirmDialog";

interface AdminWholesaleClientProps {
  initialUsers: IUser[];
}

export default function AdminWholesaleClient({ initialUsers }: AdminWholesaleClientProps) {
  const [users, setUsers] = useState<IUser[]>(initialUsers);
  const [isUpdating, setIsUpdating] = useState<string | null>(null);

  // Add / Edit Customer Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<IUser | null>(null);
  const [formName, setFormName] = useState("");
  const [formEmail, setFormEmail] = useState("");
  const [formPhone, setFormPhone] = useState("");
  const [formBusinessName, setFormBusinessName] = useState("");
  const [formTaxId, setFormTaxId] = useState("");
  const [formDiscount, setFormDiscount] = useState<number>(10);
  const [formOpeningBalance, setFormOpeningBalance] = useState<number>(0);
  const [isSavingModal, setIsSavingModal] = useState(false);

  // Delete Confirm
  const [deleteTarget, setDeleteTarget] = useState<IUser | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const openAddModal = () => {
    setEditingUser(null);
    setFormName("");
    setFormEmail("");
    setFormPhone("");
    setFormBusinessName("");
    setFormTaxId("");
    setFormDiscount(10);
    setFormOpeningBalance(0);
    setModalOpen(true);
  };

  const openEditModal = (u: IUser) => {
    setEditingUser(u);
    setFormName(u.name || "");
    setFormEmail(u.email || "");
    setFormPhone(u.phone || "");
    setFormBusinessName(u.businessName || "");
    setFormTaxId(u.taxId || "");
    setFormDiscount(u.customDiscount || 0);
    setFormOpeningBalance(0);
    setModalOpen(true);
  };

  const handleSaveCustomer = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingModal(true);
    try {
      if (editingUser) {
        const res = await fetch(`/api/wholesale/users/${editingUser._id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: formName,
            email: formEmail,
            phone: formPhone,
            businessName: formBusinessName,
            taxId: formTaxId,
            customDiscount: formDiscount,
          }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Update failed");
        setUsers((prev) =>
          prev.map((u) => (u._id === editingUser._id ? { ...u, ...data.user } : u))
        );
        toast.success("Wholesale customer updated");
      } else {
        const res = await fetch("/api/wholesale/users", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: formName,
            email: formEmail,
            phone: formPhone,
            businessName: formBusinessName,
            taxId: formTaxId,
            customDiscount: formDiscount,
            openingBalance: formOpeningBalance,
          }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Creation failed");
        setUsers((prev) => [data, ...prev]);
        toast.success("Wholesale customer added");
      }
      setModalOpen(false);
    } catch (err: any) {
      toast.error(err.message || "Failed to save customer");
    } finally {
      setIsSavingModal(false);
    }
  };

  const handleDeleteCustomer = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    try {
      const res = await fetch(`/api/wholesale/users/${deleteTarget._id}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Delete failed");
      setUsers((prev) => prev.filter((u) => u._id !== deleteTarget._id));
      toast.success("Wholesale customer deleted");
      setDeleteTarget(null);
    } catch (err: any) {
      toast.error(err.message || "Cannot delete customer");
    } finally {
      setIsDeleting(false);
    }
  };

  const handleUpdateWholesale = async (
    userId: string,
    status: "approved" | "rejected",
    customDiscount?: number
  ) => {
    setIsUpdating(userId);
    try {
      const res = await fetch(`/api/wholesale/users/${userId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          wholesaleStatus: status,
          customDiscount,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Update failed");

      toast.success(`Account marked as ${status}! Notification email sent to client.`);
      setUsers(
        users.map((u) =>
          u._id === userId
            ? { ...u, wholesaleStatus: status, customDiscount: customDiscount ?? u.customDiscount }
            : u
        )
      );
    } catch (err: any) {
      toast.error(err.message || "Failed to update user");
    } finally {
      setIsUpdating(null);
    }
  };

  const handleSetDiscount = async (userId: string, discount: number) => {
    setIsUpdating(userId);
    try {
      const res = await fetch(`/api/wholesale/users/${userId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ customDiscount: discount }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Update failed");

      toast.success(`Custom discount updated to ${discount}%`);
      setUsers(
        users.map((u) => (u._id === userId ? { ...u, customDiscount: discount } : u))
      );
    } catch (err: any) {
      toast.error(err.message || "Failed to update discount");
    } finally {
      setIsUpdating(null);
    }
  };

  return (
    <>
      <div className="bg-white dark:bg-zinc-900 border border-[#E8EAEF] dark:border-zinc-800 rounded-[10px] overflow-hidden">
        <div className="px-4 py-3.5 border-b border-slate-100 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <h3 className="text-[13px] font-bold text-slate-900 dark:text-zinc-100">
              Wholesale Partner Accounts
            </h3>
            <span className="px-2 py-0.5 rounded-[5px] bg-slate-100 dark:bg-zinc-800 text-[11px] font-bold text-slate-600 dark:text-zinc-300 tabular-nums">
              {users.length}
            </span>
          </div>
          <button
            type="button"
            onClick={openAddModal}
            className="inline-flex items-center gap-1.5 h-9 px-3.5 !rounded-[5px] bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Wholesale Customer
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead>
              <tr className="bg-slate-50/80 dark:bg-zinc-950/60 border-b border-slate-200 dark:border-zinc-800 text-slate-500 uppercase font-bold tracking-wider text-[10.5px]">
                <th className="py-3 px-4">Business &amp; Contact</th>
                <th className="py-3 px-3 text-center">Tax ID / BIN</th>
                <th className="py-3 px-3 text-center">Phone</th>
                <th className="py-3 px-3 text-center">Status</th>
                <th className="py-3 px-3 text-center">Custom Discount %</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-zinc-800">
              {users.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-slate-400">
                    No wholesale accounts registered yet.
                  </td>
                </tr>
              ) : (
                users.map((u) => (
                  <tr
                    key={u._id}
                    className="hover:bg-slate-50/70 dark:hover:bg-zinc-800/40 transition-colors"
                  >
                    <td className="py-3.5 px-4">
                      <p className="font-semibold text-[12.5px] text-slate-900 dark:text-zinc-100">
                        {u.businessName || "Unnamed Business"}
                      </p>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        {u.name} &bull; {u.email}
                      </p>
                    </td>

                    <td className="py-3.5 px-3 text-center font-mono font-semibold text-slate-700 dark:text-zinc-200">
                      {u.taxId || "N/A"}
                    </td>

                    <td className="py-3.5 px-3 text-center text-slate-600 dark:text-zinc-300 font-mono text-[11.5px]">
                      {u.phone || "N/A"}
                    </td>

                    <td className="py-3.5 px-3 text-center">
                      <AdminBadge
                        dot
                        variant={
                          u.wholesaleStatus === "approved"
                            ? "success"
                            : u.wholesaleStatus === "pending"
                            ? "warning"
                            : "danger"
                        }
                        className="uppercase"
                      >
                        {u.wholesaleStatus}
                      </AdminBadge>
                    </td>

                    <td className="py-3.5 px-3 text-center">
                      <div className="inline-flex items-center gap-1.5 font-mono">
                        <input
                          type="number"
                          min={0}
                          max={80}
                          defaultValue={u.customDiscount || 0}
                          onBlur={(e) =>
                            handleSetDiscount(u._id, parseFloat(e.target.value) || 0)
                          }
                          className="w-16 h-8 px-2 text-center font-bold !rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus:outline-none focus:border-blue-600"
                        />
                        <span className="text-slate-400 font-bold">%</span>
                      </div>
                    </td>

                    <td className="py-3.5 px-4 text-right">
                      <div className="inline-flex items-center justify-end gap-1.5">
                        {u.wholesaleStatus !== "approved" && (
                          <button
                            type="button"
                            onClick={() =>
                              handleUpdateWholesale(u._id, "approved", u.customDiscount || 20)
                            }
                            disabled={isUpdating === u._id}
                            title="Approve wholesale partner"
                            aria-label="Approve wholesale partner"
                            className="w-8 h-8 inline-flex items-center justify-center !rounded-[5px] border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 transition-colors disabled:opacity-50"
                          >
                            <Check className="w-3.5 h-3.5" />
                          </button>
                        )}

                        {u.wholesaleStatus !== "rejected" && (
                          <button
                            type="button"
                            onClick={() => handleUpdateWholesale(u._id, "rejected")}
                            disabled={isUpdating === u._id}
                            title="Reject wholesale application"
                            aria-label="Reject wholesale application"
                            className="w-8 h-8 inline-flex items-center justify-center !rounded-[5px] border border-amber-200 bg-amber-50 hover:bg-amber-100 text-amber-700 transition-colors disabled:opacity-50"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => openEditModal(u)}
                          title="Edit Customer"
                          aria-label="Edit Customer"
                          className="w-8 h-8 inline-flex items-center justify-center !rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:bg-slate-100 dark:hover:bg-zinc-800 text-slate-600 dark:text-zinc-300 transition-colors"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>

                        <button
                          type="button"
                          onClick={() => setDeleteTarget(u)}
                          title="Delete Customer (Blocked if due > 0)"
                          aria-label="Delete Customer"
                          className="w-8 h-8 inline-flex items-center justify-center !rounded-[5px] border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-600 transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <AdminModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingUser ? "Edit Wholesale Customer" : "Add Wholesale Customer"}
        subtitle="Manage corporate buyer contact info, Tax/BIN ID, and discount."
        maxWidth="max-w-lg"
      >
        <form onSubmit={handleSaveCustomer} className="space-y-4 pt-1">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="relative rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-blue-600 transition-colors">
              <label className="absolute -top-2 left-2.5 bg-white dark:bg-zinc-900 px-1 !text-[11px] font-semibold !text-slate-500">
                Contact Name *
              </label>
              <input
                type="text"
                value={formName}
                onChange={(e) => setFormName(e.target.value)}
                required
                placeholder="e.g. Rahim Uddin"
                className="w-full h-11 px-3 !bg-transparent !border-0 !ring-0 text-[13px] text-slate-800 dark:text-zinc-100 focus:!outline-none"
              />
            </div>

            <div className="relative rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-blue-600 transition-colors">
              <label className="absolute -top-2 left-2.5 bg-white dark:bg-zinc-900 px-1 !text-[11px] font-semibold !text-slate-500">
                Business Name
              </label>
              <input
                type="text"
                value={formBusinessName}
                onChange={(e) => setFormBusinessName(e.target.value)}
                placeholder="e.g. Dhaka Apparel Ltd"
                className="w-full h-11 px-3 !bg-transparent !border-0 !ring-0 text-[13px] text-slate-800 dark:text-zinc-100 focus:!outline-none"
              />
            </div>

            <div className="relative rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-blue-600 transition-colors">
              <label className="absolute -top-2 left-2.5 bg-white dark:bg-zinc-900 px-1 !text-[11px] font-semibold !text-slate-500">
                Email *
              </label>
              <input
                type="email"
                value={formEmail}
                onChange={(e) => setFormEmail(e.target.value)}
                required
                placeholder="buyer@company.com"
                className="w-full h-11 px-3 !bg-transparent !border-0 !ring-0 text-[13px] text-slate-800 dark:text-zinc-100 focus:!outline-none"
              />
            </div>

            <div className="relative rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-blue-600 transition-colors">
              <label className="absolute -top-2 left-2.5 bg-white dark:bg-zinc-900 px-1 !text-[11px] font-semibold !text-slate-500">
                Phone
              </label>
              <input
                type="text"
                value={formPhone}
                onChange={(e) => setFormPhone(e.target.value)}
                placeholder="+8801..."
                className="w-full h-11 px-3 !bg-transparent !border-0 !ring-0 text-[13px] text-slate-800 dark:text-zinc-100 focus:!outline-none"
              />
            </div>

            <div className="relative rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-blue-600 transition-colors">
              <label className="absolute -top-2 left-2.5 bg-white dark:bg-zinc-900 px-1 !text-[11px] font-semibold !text-slate-500">
                Tax ID / BIN
              </label>
              <input
                type="text"
                value={formTaxId}
                onChange={(e) => setFormTaxId(e.target.value)}
                placeholder="BIN-123456"
                className="w-full h-11 px-3 !bg-transparent !border-0 !ring-0 text-[13px] text-slate-800 dark:text-zinc-100 focus:!outline-none"
              />
            </div>

            <div className="relative rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-blue-600 transition-colors">
              <label className="absolute -top-2 left-2.5 bg-white dark:bg-zinc-900 px-1 !text-[11px] font-semibold !text-slate-500">
                Custom Discount (%)
              </label>
              <input
                type="number"
                min={0}
                max={80}
                value={formDiscount}
                onChange={(e) => setFormDiscount(Number(e.target.value) || 0)}
                className="w-full h-11 px-3 !bg-transparent !border-0 !ring-0 text-[13px] text-slate-800 dark:text-zinc-100 focus:!outline-none"
              />
            </div>

            {!editingUser && (
              <div className="sm:col-span-2 relative rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-blue-600 transition-colors">
                <label className="absolute -top-2 left-2.5 bg-white dark:bg-zinc-900 px-1 !text-[11px] font-semibold !text-slate-500">
                  Previous / Opening Due Balance (৳)
                </label>
                <input
                  type="number"
                  min={0}
                  step="any"
                  value={formOpeningBalance}
                  onChange={(e) => setFormOpeningBalance(Number(e.target.value) || 0)}
                  className="w-full h-11 px-3 !bg-transparent !border-0 !ring-0 text-[13px] text-slate-800 dark:text-zinc-100 focus:!outline-none"
                />
              </div>
            )}
          </div>

          <div className="flex justify-end gap-2.5 pt-3 border-t border-slate-100 dark:border-zinc-800">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="h-9 px-4 !rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:bg-slate-50 dark:hover:bg-zinc-800 text-xs font-semibold text-slate-700 dark:text-zinc-200 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSavingModal}
              className="h-9 px-4 !rounded-[5px] bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold transition-colors disabled:opacity-50"
            >
              {isSavingModal
                ? "Saving..."
                : editingUser
                ? "Save Changes"
                : "Add Customer"}
            </button>
          </div>
        </form>
      </AdminModal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDeleteCustomer}
        title="Delete Wholesale Customer"
        description={`Are you sure you want to delete ${
          deleteTarget?.businessName || deleteTarget?.name
        }? Deletion is automatically blocked if the customer has any outstanding due.`}
        confirmLabel="Delete Customer"
        loading={isDeleting}
      />
    </>
  );
}
