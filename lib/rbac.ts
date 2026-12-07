export type StaffRole = "admin" | "manager" | "sales_staff";

export function isStaffRole(role?: string | null): boolean {
  return role === "admin" || role === "manager" || role === "sales_staff";
}

export function canManageInventory(role?: string | null): boolean {
  return role === "admin" || role === "manager";
}

export function canManageAccounting(role?: string | null): boolean {
  return role === "admin" || role === "manager";
}

export function canProcessSales(role?: string | null): boolean {
  return isStaffRole(role);
}

export function canManageUsersAndRoles(role?: string | null): boolean {
  return role === "admin";
}
