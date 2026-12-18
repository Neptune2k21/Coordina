import type { WorkspaceRole } from "@/types/workspace"

export function roleLabel(role: WorkspaceRole) {
  return role === "OWNER" ? "Owner" : "Member"
}
