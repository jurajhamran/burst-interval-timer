import type { AuthUser } from "./types/types";

export function initials(
  name: string | null,
  email: string | null,
): string {
  const source = name?.trim() || email?.trim() || "";
  if (!source) return "?";
  const parts = source.split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function accountName(user: AuthUser | null): string {
  return user?.displayName?.trim() || user?.email?.trim() || "Account";
}
